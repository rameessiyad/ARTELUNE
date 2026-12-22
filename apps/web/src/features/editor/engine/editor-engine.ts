import { ActiveSelection, Canvas, Circle, Ellipse, FabricImage, FabricObject, Line, Point, Polygon, Rect, Textbox, Triangle } from "fabric";
import type { DesignDocument } from "@/types/api";
import { resolveAssetUrl } from "@/lib/api/assets";
import { loadFont, loadFonts } from "./fonts";
import { History } from "./history";
import { toStackOrder, typeLabel, type LayerItem } from "./layers";
import { CUSTOM_PROPS, collectFontFamilies, fromStoredJson, toStoredJson } from "./serialization";
import type { ArtboardSnapshot, EditorSnapshots, ImageMask, ObjectKind, RuntimeDocument, SelectionSnapshot, ShapeKind, TextPreset, Topic } from "./types";
import { MAX_ZOOM, MIN_ZOOM, centeredVpt, fitZoom, stepZoom, toDesignPoint, zoomAtPoint, type Vpt } from "./viewport";

const PRIMARY = "#7565F5";
const TEXT_COLOR = "#11152B";
const HISTORY_LIMIT = 50;

/** Meta we attach to Fabric objects. */
type Obj = FabricObject & { id?: string; name?: string; locked?: boolean; assetPath?: string };

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const EMPTY_SELECTION: SelectionSnapshot = {
  ids: [], count: 0, kind: null, name: "", left: 0, top: 0, width: 0, height: 0, angle: 0, opacity: 1, fill: "#000000", stroke: "#000000",
  strokeWidth: 0, cornerRadius: 0, locked: false, text: null, imageMask: "none",
};

/**
 * All Fabric.js access lives here. React talks to the canvas only through this class and its
 * immutable snapshots, so the rendering engine can change without touching the UI.
 * Pointer-driven interactions (drag/resize/pan) never go through React state.
 */
export class EditorEngine {
  canvas: Canvas | null = null;
  /** Increments on every document change; autosave listens to the "document" topic. */
  revision = 0;

  private snap: EditorSnapshots = {
    selection: EMPTY_SELECTION,
    layers: [],
    viewport: { zoom: 1 },
    history: { canUndo: false, canRedo: false },
    artboard: { width: 1080, height: 1080, background: "#FFFFFF" },
  };
  private history = new History(HISTORY_LIMIT);
  private listeners: Record<Topic, Set<() => void>> = { selection: new Set(), layers: new Set(), viewport: new Set(), history: new Set(), artboard: new Set(), document: new Set() };
  private subscribers = new Map<Topic, (fn: () => void) => () => void>();
  private pending = new Set<Topic>();
  private restoring = false;
  private silent = false; // suppress selection events while we temporarily dissolve an ActiveSelection
  private restoreChain: Promise<void> = Promise.resolve();
  private commitTimer: ReturnType<typeof setTimeout> | null = null;
  private textDirty = false;
  private spaceDown = false;
  private panning = false;
  private lastPointer = { x: 0, y: 0 };
  private userMovedViewport = false;
  private view = { w: 0, h: 0 };
  private disposed = false;

  /* ------------------------------------------------------------------ subscriptions */

  /** Stable per-topic subscribe function (required by useSyncExternalStore). */
  subscribe = (topic: Topic) => {
    let fn = this.subscribers.get(topic);
    if (!fn) {
      fn = (cb) => {
        this.listeners[topic].add(cb);
        return () => this.listeners[topic].delete(cb);
      };
      this.subscribers.set(topic, fn);
    }
    return fn;
  };
  getSelection = () => this.snap.selection;
  getLayers = () => this.snap.layers;
  getViewport = () => this.snap.viewport;
  getHistory = () => this.snap.history;
  getArtboard = () => this.snap.artboard;

  private emit(topic: Topic) {
    if (topic === "layers") this.snap.layers = this.computeLayers();
    this.listeners[topic].forEach((l) => l());
  }
  /** Coalesces rapid emissions (e.g. wheel zoom) to one per animation frame. */
  private emitSoon(topic: Topic) {
    if (this.pending.has(topic)) return;
    this.pending.add(topic);
    requestAnimationFrame(() => {
      this.pending.delete(topic);
      if (!this.disposed) this.emit(topic);
    });
  }

  /* ------------------------------------------------------------------ lifecycle */

  mount(el: HTMLCanvasElement, width: number, height: number) {
    Object.assign(FabricObject.ownDefaults, {
      borderColor: PRIMARY, cornerColor: "#ffffff", cornerStrokeColor: PRIMARY, cornerStyle: "circle", cornerSize: 10, touchCornerSize: 28,
      transparentCorners: false, borderScaleFactor: 1.5, padding: 0,
    });
    const c = new Canvas(el, {
      width, height, preserveObjectStacking: true, selection: true, fireMiddleClick: true, stopContextMenu: true, renderOnAddRemove: false,
      selectionColor: "rgba(117,101,245,0.10)", selectionBorderColor: PRIMARY, selectionLineWidth: 1,
    });
    this.canvas = c;
    this.view = { w: width, h: height };

    const selection = () => {
      if (!this.silent) this.refreshSelection();
    };
    c.on("selection:created", selection);
    c.on("selection:updated", selection);
    c.on("selection:cleared", selection);
    c.on("object:added", () => this.emitSoon("layers"));
    c.on("object:removed", () => this.emitSoon("layers"));
    c.on("object:modified", (e) => {
      const t = e.target as Obj | undefined;
      if (t && !(t instanceof ActiveSelection)) this.normalizeScale(t);
      this.commit(); // fires once per completed drag/resize/rotate, never per pointer move
      this.refreshSelection();
    });
    c.on("text:changed", () => {
      this.textDirty = true;
    });
    c.on("text:editing:exited", () => {
      if (this.textDirty) {
        this.textDirty = false;
        this.commit();
      }
      this.refreshSelection();
      this.emitSoon("layers");
    });
    c.on("before:render", ({ ctx }) => this.drawArtboard(ctx));
    c.on("mouse:down", (opt) => {
      const e = opt.e as MouseEvent;
      if (this.spaceDown || e.button === 1) {
        this.panning = true;
        this.lastPointer = { x: e.clientX, y: e.clientY };
        c.selection = false;
        c.setCursor("grabbing");
        e.preventDefault();
      }
    });
    c.on("mouse:move", (opt) => {
      if (!this.panning) return;
      const e = opt.e as MouseEvent;
      c.relativePan(new Point(e.clientX - this.lastPointer.x, e.clientY - this.lastPointer.y));
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.userMovedViewport = true;
    });
    c.on("mouse:up", () => {
      if (!this.panning) return;
      this.panning = false;
      c.selection = !this.spaceDown;
      c.setCursor(this.spaceDown ? "grab" : "default");
    });
  }

  dispose() {
    this.disposed = true;
    if (this.commitTimer) clearTimeout(this.commitTimer);
    Object.values(this.listeners).forEach((s) => s.clear());
    void this.canvas?.dispose();
    this.canvas = null;
  }

  /* ------------------------------------------------------------------ document load / save */

  /**
   * Replaces the canvas with a stored design. Fonts are loaded first so text measures correctly.
   * Pass `history` to resume a slide's own undo stack (presentations); otherwise history starts fresh.
   */
  async load(doc: Pick<DesignDocument, "canvas_json" | "canvas_width" | "canvas_height" | "background_color">, history?: History) {
    const c = this.canvas;
    if (!c) return;
    const runtime = fromStoredJson(doc.canvas_json, resolveAssetUrl);
    this.restoring = true;
    try {
      await loadFonts(collectFontFamilies(runtime));
      await c.loadFromJSON(runtime);
      this.snap.artboard = { width: doc.canvas_width, height: doc.canvas_height, background: doc.background_color };
      this.prepareObjects();
    } finally {
      this.restoring = false;
    }
    if (history) this.history = history;
    else {
      this.history = new History(HISTORY_LIMIT);
      this.history.reset(JSON.stringify(this.serializeDocument()));
    }
    this.snap.history = { canUndo: this.history.canUndo, canRedo: this.history.canRedo };
    this.userMovedViewport = false;
    this.fit();
    this.refreshSelection();
    this.emit("artboard");
    this.emit("history");
    this.emit("layers");
    c.requestRenderAll(); // renderOnAddRemove is off, so a reload (e.g. switching slides) must ask for a paint
  }

  /** The undo stack of the document currently on the canvas (presentations stash it per slide). */
  currentHistory(): History {
    return this.history;
  }

  /** Runtime JSON (absolute image URLs). Used for history, rendering and export. */
  serializeDocument(): RuntimeDocument {
    const c = this.canvas!;
    // Fabric stores children of an ActiveSelection in group-relative coordinates, so dissolve it while serializing.
    const active = c.getActiveObject();
    const ids = active instanceof ActiveSelection ? this.idsOf(active.getObjects()) : null;
    if (ids) {
      this.silent = true;
      c.discardActiveObject();
    }
    const json = c.toObject(CUSTOM_PROPS) as unknown as RuntimeDocument["json"];
    if (ids) {
      this.reselect(ids);
      this.silent = false;
    }
    const { width, height, background } = this.snap.artboard;
    return { json: { version: json.version, objects: json.objects }, width, height, background };
  }

  /** Payload shape stored in PostgreSQL (image references only, no host URLs, no base64). */
  getStoredDocument() {
    const doc = this.serializeDocument();
    return { canvas_json: toStoredJson(doc.json), canvas_width: doc.width, canvas_height: doc.height, background_color: doc.background };
  }

  /* ------------------------------------------------------------------ history */

  private commit() {
    if (this.restoring || !this.canvas || this.disposed) return;
    if (this.commitTimer) clearTimeout(this.commitTimer);
    this.commitTimer = null;
    if (this.history.push(JSON.stringify(this.serializeDocument()))) {
      this.syncHistory();
      this.revision += 1;
      this.emit("document");
    }
  }
  /** Debounced commit for continuous controls (sliders, color drags, arrow-key nudging). */
  private commitSoon(ms = 450) {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    this.commitTimer = setTimeout(() => this.commit(), ms);
  }
  /** Flushes any debounced change into history (e.g. at the end of a layer drag). */
  commitNow() {
    this.commit();
  }
  private syncHistory() {
    this.snap.history = { canUndo: this.history.canUndo, canRedo: this.history.canRedo };
    this.emit("history");
  }

  undo() {
    this.commit(); // capture any pending debounced edit first
    const s = this.history.undo();
    if (s) this.restore(s);
  }
  redo() {
    this.commit();
    const s = this.history.redo();
    if (s) this.restore(s);
  }

  private restore(serialized: string) {
    this.syncHistory();
    this.restoreChain = this.restoreChain.then(async () => {
      const c = this.canvas;
      if (!c || this.disposed) return;
      const doc = JSON.parse(serialized) as RuntimeDocument;
      const keep = this.selectedIds();
      const vpt = [...c.viewportTransform] as Vpt;
      this.restoring = true;
      try {
        await loadFonts(collectFontFamilies(doc.json));
        await c.loadFromJSON(doc.json);
        this.snap.artboard = { width: doc.width, height: doc.height, background: doc.background };
        c.setViewportTransform(vpt);
        this.prepareObjects();
        this.reselect(keep);
      } finally {
        this.restoring = false;
      }
      this.revision += 1;
      this.emit("document");
      this.emit("artboard");
      this.emit("layers");
      this.refreshSelection();
      c.requestRenderAll();
    });
  }

  /* ------------------------------------------------------------------ viewport */

  getZoom() {
    return this.canvas?.getZoom() ?? 1;
  }
  private vpt(): Vpt {
    return [...this.canvas!.viewportTransform] as Vpt;
  }
  private applyVpt(vpt: Vpt) {
    this.canvas!.setViewportTransform(vpt);
    this.snap.viewport = { zoom: vpt[0] };
    this.emitSoon("viewport");
  }

  resize(width: number, height: number) {
    const c = this.canvas;
    if (!c || width < 10 || height < 10) return;
    const dw = width - this.view.w;
    const dh = height - this.view.h;
    const first = this.view.w === 0;
    this.view = { w: width, h: height };
    c.setDimensions({ width, height });
    if (first || !this.userMovedViewport) this.fit();
    else c.relativePan(new Point(dw / 2, dh / 2)); // keep what's centered, centered
  }

  fit() {
    if (!this.canvas) return;
    const { width, height } = this.snap.artboard;
    const zoom = fitZoom(this.view.w, this.view.h, width, height);
    this.applyVpt(centeredVpt(this.view.w, this.view.h, width, height, zoom));
    this.userMovedViewport = false;
  }
  zoomTo(zoom: number, screenPoint?: { x: number; y: number }) {
    if (!this.canvas) return;
    this.userMovedViewport = true;
    this.applyVpt(zoomAtPoint(this.vpt(), screenPoint ?? { x: this.view.w / 2, y: this.view.h / 2 }, zoom));
  }
  zoomStep(direction: 1 | -1) {
    this.zoomTo(stepZoom(this.getZoom(), direction));
  }
  /** Multiplicative zoom for wheel/pinch gestures. */
  zoomBy(factor: number, screenPoint: { x: number; y: number }) {
    this.zoomTo(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.getZoom() * factor)), screenPoint);
  }
  panBy(dx: number, dy: number) {
    if (!this.canvas) return;
    this.userMovedViewport = true;
    this.canvas.relativePan(new Point(dx, dy));
  }
  setSpacePan(down: boolean) {
    const c = this.canvas;
    if (!c) return;
    this.spaceDown = down;
    c.skipTargetFind = down; // otherwise pressing on an object would start dragging it
    c.selection = !down;
    c.defaultCursor = down ? "grab" : "default";
    c.setCursor(down ? "grab" : "default");
  }

  /* ------------------------------------------------------------------ artboard */

  /** Draws the artboard in design space under the objects. Runs inside Fabric's render loop. */
  private drawArtboard(ctx: CanvasRenderingContext2D) {
    const c = this.canvas;
    if (!c) return;
    const { width, height, background } = this.snap.artboard;
    const v = c.viewportTransform;
    ctx.save();
    ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    ctx.shadowColor = "rgba(9, 13, 27, 0.28)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = background === "transparent" ? "#ffffff" : background;
    ctx.fillRect(0, 0, width, height);
    ctx.shadowColor = "transparent";
    if (background === "transparent") {
      const size = Math.max(16, Math.ceil(Math.max(width, height) / 60));
      ctx.fillStyle = "#d9dbe6";
      for (let y = 0; y * size < height; y++) {
        for (let x = y % 2; x * size < width; x += 2) {
          ctx.fillRect(x * size, y * size, Math.min(size, width - x * size), Math.min(size, height - y * size));
        }
      }
    }
    ctx.restore();
  }

  getArtboardInfo(): ArtboardSnapshot {
    return this.snap.artboard;
  }
  setArtboardSize(width: number, height: number) {
    const w = Math.round(width);
    const h = Math.round(height);
    if (!(w >= 1 && w <= 8000 && h >= 1 && h <= 8000)) return false;
    this.snap.artboard = { ...this.snap.artboard, width: w, height: h };
    this.emit("artboard");
    this.fit();
    this.commit();
    this.canvas?.requestRenderAll();
    return true;
  }
  setArtboardBackground(color: string, soft = true) {
    this.snap.artboard = { ...this.snap.artboard, background: color };
    this.emit("artboard");
    this.canvas?.requestRenderAll();
    if (soft) this.commitSoon();
    else this.commit();
  }

  /* ------------------------------------------------------------------ creating objects */

  private visibleCenter() {
    const { width, height } = this.snap.artboard;
    const v = this.vpt();
    const tl = toDesignPoint(v, 0, 0);
    const br = toDesignPoint(v, this.view.w, this.view.h);
    const x0 = Math.max(0, tl.x), x1 = Math.min(width, br.x), y0 = Math.max(0, tl.y), y1 = Math.min(height, br.y);
    return x1 > x0 && y1 > y0 ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } : { x: width / 2, y: height / 2 };
  }

  private finishAdd(obj: Obj, label: string, edit = false) {
    const c = this.canvas!;
    this.ensureMeta(obj, label);
    const { x, y } = this.visibleCenter();
    const jitter = (c.getObjects().length % 6) * 14; // avoid perfectly stacked duplicates
    obj.set({ left: x - obj.getScaledWidth() / 2 + jitter, top: y - obj.getScaledHeight() / 2 + jitter });
    c.add(obj);
    obj.setCoords();
    c.setActiveObject(obj);
    if (edit && obj instanceof Textbox) {
      // The toolbar button that triggered this keeps focus otherwise, and typing would never reach the text.
      (document.activeElement as HTMLElement | null)?.blur?.();
      obj.enterEditing();
      obj.selectAll();
    }
    c.requestRenderAll();
    this.commit();
    this.refreshSelection();
    this.emit("layers");
    return obj;
  }

  async addText(preset: TextPreset) {
    await loadFont("Inter");
    const spec = {
      heading: { text: "Add a heading", fontSize: 96, fontWeight: 700, name: "Heading" },
      subheading: { text: "Add a subheading", fontSize: 56, fontWeight: 600, name: "Subheading" },
      body: { text: "Add a little bit of body text", fontSize: 32, fontWeight: 400, name: "Body text" },
    }[preset];
    const t = new Textbox(spec.text, {
      fontFamily: "Inter", fontSize: spec.fontSize, fontWeight: spec.fontWeight, fill: TEXT_COLOR, textAlign: "left", lineHeight: 1.15,
      width: Math.min(this.snap.artboard.width * 0.7, 900),
    });
    t.setControlsVisibility({ mt: false, mb: false });
    return this.finishAdd(t, spec.name, true);
  }

  addShape(kind: ShapeKind) {
    const common = { strokeUniform: true, stroke: TEXT_COLOR, strokeWidth: 0 };
    let obj: Obj;
    let label: string;
    switch (kind) {
      case "rect": obj = new Rect({ ...common, width: 320, height: 320, fill: PRIMARY, rx: 0, ry: 0 }); label = "Rectangle"; break;
      case "circle": obj = new Circle({ ...common, radius: 160, fill: "#35BDEB" }); label = "Circle"; break;
      case "triangle": obj = new Triangle({ ...common, width: 340, height: 300, fill: "#26C99A" }); label = "Triangle"; break;
      case "line": obj = new Line([0, 0, 360, 0], { stroke: TEXT_COLOR, strokeWidth: 8, strokeLineCap: "round", strokeUniform: true }); label = "Line"; break;
      case "polygon": {
        const pts = Array.from({ length: 6 }, (_, i) => ({ x: 160 + 160 * Math.cos((Math.PI / 3) * i), y: 160 + 160 * Math.sin((Math.PI / 3) * i) }));
        obj = new Polygon(pts, { ...common, fill: "#F5A623" });
        label = "Hexagon";
        break;
      }
    }
    return this.finishAdd(obj, label);
  }

  /** Adds an already-uploaded image. `assetPath` is the storage reference persisted in the document. */
  async addImage(url: string, assetPath: string, name = "Image") {
    const img = (await FabricImage.fromURL(url, { crossOrigin: "anonymous" })) as Obj & FabricImage;
    const { width, height } = this.snap.artboard;
    const scale = Math.min(1, (width * 0.6) / (img.width || 1), (height * 0.6) / (img.height || 1));
    img.set({ scaleX: scale, scaleY: scale, assetPath } as Partial<FabricObject>);
    return this.finishAdd(img, name.replace(/\.[^.]+$/, "") || "Image");
  }

  /* ------------------------------------------------------------------ selection + properties */

  private objectsById() {
    return new Map((this.canvas?.getObjects() ?? []).map((o) => [(o as Obj).id, o as Obj]));
  }
  private idsOf(objs: FabricObject[]) {
    return objs.map((o) => (o as Obj).id).filter((x): x is string => !!x);
  }
  private selectedIds() {
    return this.canvas ? this.idsOf(this.canvas.getActiveObjects()) : [];
  }
  private reselect(ids: string[]) {
    const c = this.canvas;
    if (!c) return;
    const map = this.objectsById();
    const objs = ids.map((id) => map.get(id)).filter((o): o is Obj => !!o && o.visible !== false);
    c.discardActiveObject();
    if (objs.length === 1) c.setActiveObject(objs[0]!);
    else if (objs.length > 1) c.setActiveObject(new ActiveSelection(objs, { canvas: c }));
  }
  /** True while the user is typing inside a text object (editor shortcuts must stand down). */
  isTyping() {
    const a = this.canvas?.getActiveObject();
    return a instanceof Textbox && !!a.isEditing;
  }

  private kindOf(o: FabricObject): ObjectKind {
    if (o instanceof Textbox) return "text";
    if (o instanceof FabricImage) return "image";
    if (o instanceof Rect) return "rect";
    if (o instanceof Circle || o instanceof Ellipse) return "ellipse";
    if (o instanceof Triangle) return "triangle";
    if (o instanceof Line) return "line";
    return "polygon";
  }
  private colorOf(v: unknown, fallback: string) {
    return typeof v === "string" && v.startsWith("#") ? v : fallback;
  }

  private refreshSelection() {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getActiveObjects() as Obj[];
    let s: SelectionSnapshot = EMPTY_SELECTION;
    if (objs.length === 1) {
      const o = objs[0]!;
      s = {
        ids: this.idsOf(objs), count: 1, kind: this.kindOf(o), name: o.name ?? typeLabel(o.type), left: round(o.left), top: round(o.top),
        width: round(o.getScaledWidth()), height: round(o.getScaledHeight()), angle: round(o.angle ?? 0), opacity: o.opacity ?? 1,
        fill: this.colorOf(o.fill, "#000000"), stroke: this.colorOf(o.stroke, "#000000"), strokeWidth: o.strokeWidth ?? 0,
        cornerRadius: o instanceof Rect ? round(o.rx ?? 0, 1) : 0, locked: !!o.locked,
        text: o instanceof Textbox
          ? { fontFamily: o.fontFamily, fontSize: round(o.fontSize, 1), bold: Number(o.fontWeight) >= 600 || o.fontWeight === "bold", italic: o.fontStyle === "italic", underline: !!o.underline, align: o.textAlign, charSpacing: o.charSpacing ?? 0, lineHeight: o.lineHeight }
          : null,
        imageMask: o instanceof FabricImage ? (o.clipPath instanceof Ellipse ? "circle" : o.clipPath instanceof Rect ? "rounded" : "none") : "none",
      };
    } else if (objs.length > 1) {
      s = { ...EMPTY_SELECTION, ids: this.idsOf(objs), count: objs.length, kind: "multi", opacity: objs[0]?.opacity ?? 1, locked: objs.every((o) => o.locked) };
    }
    this.snap.selection = s;
    this.emit("selection");
  }

  private single(): Obj | null {
    const objs = this.canvas?.getActiveObjects() ?? [];
    return objs.length === 1 ? (objs[0] as Obj) : null;
  }

  /** Applies props to the selection. `now` records history immediately; `soon` debounces continuous input. */
  updateSelected(props: Record<string, unknown>, mode: "now" | "soon" = "soon") {
    const c = this.canvas;
    const objs = c?.getActiveObjects() ?? [];
    if (!c || !objs.length) return;
    for (const o of objs) {
      o.set(props);
      if (o instanceof Textbox) o.initDimensions();
      o.setCoords();
    }
    c.getActiveObject()?.setCoords();
    c.requestRenderAll();
    this.refreshSelection();
    if (mode === "now") this.commit();
    else this.commitSoon();
  }

  setPosition(left?: number, top?: number) {
    const props: Record<string, number> = {};
    if (left !== undefined) props.left = left;
    if (top !== undefined) props.top = top;
    this.updateSelected(props, "now");
  }
  setSize(width?: number, height?: number) {
    const o = this.single();
    if (!o) return;
    if (o instanceof Textbox) {
      if (width && width > 10) this.updateSelected({ width }, "now"); // text height follows its content
      return;
    }
    const props: Record<string, number> = {};
    if (width && width > 0) props.scaleX = width / (o.width || 1);
    if (height && height > 0) props.scaleY = height / (o.height || 1);
    this.updateSelected(props, "now");
  }
  async setTextProps(p: Partial<{ fontFamily: string; fontSize: number; bold: boolean; italic: boolean; underline: boolean; align: string; charSpacing: number; lineHeight: number }>) {
    if (p.fontFamily) await loadFont(p.fontFamily);
    const props: Record<string, unknown> = {};
    if (p.fontFamily !== undefined) props.fontFamily = p.fontFamily;
    if (p.fontSize !== undefined) props.fontSize = p.fontSize;
    if (p.bold !== undefined) props.fontWeight = p.bold ? 700 : 400;
    if (p.italic !== undefined) props.fontStyle = p.italic ? "italic" : "normal";
    if (p.underline !== undefined) props.underline = p.underline;
    if (p.align !== undefined) props.textAlign = p.align;
    if (p.charSpacing !== undefined) props.charSpacing = p.charSpacing;
    if (p.lineHeight !== undefined) props.lineHeight = p.lineHeight;
    const continuous = p.fontSize !== undefined || p.charSpacing !== undefined || p.lineHeight !== undefined;
    this.updateSelected(props, continuous ? "soon" : "now");
  }
  setCornerRadius(radius: number) {
    const o = this.single();
    if (o instanceof Rect) {
      const r = Math.max(0, Math.min(radius, Math.min(o.width, o.height) / 2));
      this.updateSelected({ rx: r, ry: r });
    }
  }
  setImageMask(mask: ImageMask, record = true) {
    const o = this.single();
    if (!(o instanceof FabricImage)) return;
    const { width: w, height: h } = o;
    const side = Math.min(w, h);
    o.clipPath =
      mask === "circle" ? new Ellipse({ rx: side / 2, ry: side / 2, originX: "center", originY: "center" })
      : mask === "rounded" ? new Rect({ width: w, height: h, rx: side * 0.12, ry: side * 0.12, originX: "center", originY: "center" })
      : undefined;
    o.dirty = true;
    this.canvas!.requestRenderAll();
    this.refreshSelection();
    if (record) this.commit();
  }
  async replaceImage(url: string, assetPath: string) {
    const o = this.single();
    if (!(o instanceof FabricImage)) return;
    const mask = this.snap.selection.imageMask;
    const displayedWidth = o.getScaledWidth();
    await o.setSrc(url, { crossOrigin: "anonymous" });
    const s = displayedWidth / (o.width || 1);
    o.set({ scaleX: s, scaleY: s, assetPath } as Partial<FabricObject>);
    o.setCoords();
    this.setImageMask(mask, false);
    this.canvas!.requestRenderAll();
    this.commit();
  }
  nudge(dx: number, dy: number) {
    const o = this.canvas?.getActiveObject();
    if (!o) return;
    o.set({ left: o.left + dx, top: o.top + dy });
    o.setCoords();
    this.canvas!.requestRenderAll();
    this.refreshSelection();
    this.commitSoon(600);
  }

  /** Baking scale into real dimensions keeps text crisp and corner radii/stroke sizes predictable. */
  private normalizeScale(o: Obj) {
    const sx = o.scaleX ?? 1;
    const sy = o.scaleY ?? 1;
    if (Math.abs(sx - 1) < 1e-3 && Math.abs(sy - 1) < 1e-3) return;
    if (o instanceof Textbox) {
      o.set({ fontSize: o.fontSize * sx, width: o.width * sx, scaleX: 1, scaleY: 1 });
      o.initDimensions();
    } else if (o instanceof Rect) {
      o.set({ width: o.width * sx, height: o.height * sy, scaleX: 1, scaleY: 1 });
    } else return;
    o.setCoords();
  }

  /* ------------------------------------------------------------------ layers */

  private ensureMeta(o: Obj, label?: string) {
    if (!o.id) o.set("id" as never, uid() as never);
    if (!o.name) o.set("name" as never, (label ?? typeLabel(o.type)) as never);
  }
  /** After loading JSON: give every object an id/name and its text-box control layout. */
  private prepareObjects() {
    const seen = new Set<string>();
    for (const o of (this.canvas?.getObjects() ?? []) as Obj[]) {
      this.ensureMeta(o);
      if (o.id && seen.has(o.id)) o.set("id" as never, uid() as never); // defend against duplicated ids
      seen.add(o.id!);
      if (o instanceof Textbox) o.setControlsVisibility({ mt: false, mb: false });
    }
  }

  private computeLayers(): LayerItem[] {
    return ((this.canvas?.getObjects() ?? []) as Obj[])
      .map((o) => ({ id: o.id!, name: o.name ?? typeLabel(o.type), type: o.type, visible: o.visible !== false, locked: !!o.locked }))
      .reverse(); // top-most first, like every design tool
  }

  selectLayer(id: string, additive = false) {
    const c = this.canvas;
    const o = this.objectsById().get(id);
    if (!c || !o || o.visible === false) return;
    if (additive) {
      const ids = new Set(this.selectedIds());
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      this.reselect([...ids]);
    } else {
      c.discardActiveObject();
      c.setActiveObject(o);
    }
    c.requestRenderAll();
    this.refreshSelection();
  }
  renameLayer(id: string, name: string) {
    const o = this.objectsById().get(id);
    const clean = name.trim().slice(0, 60);
    if (!o || !clean || clean === o.name) return;
    o.set("name" as never, clean as never);
    this.commit();
    this.emit("layers");
    this.refreshSelection();
  }
  setVisible(id: string, visible: boolean) {
    const o = this.objectsById().get(id);
    const c = this.canvas;
    if (!o || !c) return;
    o.set({ visible });
    if (!visible && c.getActiveObjects().includes(o)) c.discardActiveObject();
    c.requestRenderAll();
    this.commit();
    this.emit("layers");
  }
  setLocked(id: string, locked: boolean) {
    const o = this.objectsById().get(id);
    if (!o) return;
    o.set({ locked, lockMovementX: locked, lockMovementY: locked, lockRotation: locked, lockScalingX: locked, lockScalingY: locked, hasControls: !locked } as Partial<FabricObject>);
    this.canvas!.requestRenderAll();
    this.commit();
    this.emit("layers");
    this.refreshSelection();
  }
  deleteLayer(id: string) {
    const o = this.objectsById().get(id);
    if (!o) return;
    this.canvas!.discardActiveObject();
    this.canvas!.remove(o);
    this.canvas!.requestRenderAll();
    this.commit();
    this.emit("layers");
  }
  deleteSelected() {
    const c = this.canvas;
    const objs = c?.getActiveObjects() ?? [];
    if (!c || !objs.length || this.isTyping()) return;
    c.discardActiveObject();
    c.remove(...objs);
    c.requestRenderAll();
    this.commit();
    this.emit("layers");
  }
  async duplicateSelected() {
    const c = this.canvas;
    const objs = (c?.getActiveObjects() ?? []) as Obj[];
    if (!c || !objs.length) return;
    const copies: Obj[] = [];
    for (const o of objs) {
      const copy = (await o.clone(CUSTOM_PROPS)) as Obj;
      copy.set({ left: o.left + 24, top: o.top + 24, id: uid(), name: `${o.name ?? typeLabel(o.type)} copy` } as Partial<FabricObject>);
      if (copy instanceof Textbox) copy.setControlsVisibility({ mt: false, mb: false });
      c.add(copy);
      copies.push(copy);
    }
    c.discardActiveObject();
    if (copies.length === 1) c.setActiveObject(copies[0]!);
    else c.setActiveObject(new ActiveSelection(copies, { canvas: c }));
    c.requestRenderAll();
    this.commit();
    this.emit("layers");
    this.refreshSelection();
  }
  selectAll() {
    const c = this.canvas;
    if (!c) return;
    const objs = c.getObjects().filter((o) => o.visible !== false && !(o as Obj).locked);
    c.discardActiveObject();
    if (objs.length === 1) c.setActiveObject(objs[0]!);
    else if (objs.length > 1) c.setActiveObject(new ActiveSelection(objs, { canvas: c }));
    c.requestRenderAll();
    this.refreshSelection();
  }
  clearSelection() {
    this.canvas?.discardActiveObject();
    this.canvas?.requestRenderAll();
    this.refreshSelection();
  }

  /** Reorders to match the layers panel (top-first ids). Pass `record` once the drag ends. */
  setLayerOrder(topFirstIds: string[], record = false) {
    const c = this.canvas;
    if (!c) return;
    const map = this.objectsById();
    const order = toStackOrder(c.getObjects().map((o) => (o as Obj).id!), topFirstIds);
    if (!order) return;
    order.forEach((id, index) => c.moveObjectTo(map.get(id)!, index));
    c.requestRenderAll();
    this.emit("layers");
    if (record) this.commit();
  }
  arrange(action: "front" | "forward" | "backward" | "back") {
    const c = this.canvas;
    const o = this.single();
    if (!c || !o) return;
    if (action === "front") c.bringObjectToFront(o);
    else if (action === "forward") c.bringObjectForward(o);
    else if (action === "backward") c.sendObjectBackwards(o);
    else c.sendObjectToBack(o);
    c.requestRenderAll();
    this.commit();
    this.emit("layers");
  }
}
