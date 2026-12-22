import type { EditorEngine } from "@/features/editor/engine/editor-engine";
import type { DeckStore } from "./deck";
import type { LayoutId } from "./layouts";

const CAPTURE_DEBOUNCE_MS = 400;

/**
 * Moves slide content between the DeckStore (all slides, as stored JSON) and the single Fabric canvas
 * (the active slide). Navigation is serialized, so rapid slide changes can never interleave two canvas loads.
 */
export class DeckController {
  private loadedId: string;
  private pendingCapture = false;
  private captureTimer: ReturnType<typeof setTimeout> | null = null;
  private chain: Promise<void> = Promise.resolve();
  private dirtyListeners = new Set<() => void>();
  private offs: (() => void)[] = [];
  private disposed = false;

  constructor(readonly store: DeckStore, readonly engine: EditorEngine) {
    this.loadedId = store.active.id; // the shell loads the initial slide into the engine
  }

  /** Begin listening: canvas edits mark the loaded slide for capture and raise the dirty signal immediately. */
  start() {
    this.offs.push(
      this.engine.subscribe("document")(() => {
        this.pendingCapture = true;
        if (this.captureTimer) clearTimeout(this.captureTimer);
        this.captureTimer = setTimeout(() => this.captureNow(), CAPTURE_DEBOUNCE_MS);
        this.emitDirty();
      }),
      this.store.onDirty(() => this.emitDirty()),
    );
  }

  onDirty = (fn: () => void) => {
    this.dirtyListeners.add(fn);
    return () => this.dirtyListeners.delete(fn);
  };
  private emitDirty() {
    this.dirtyListeners.forEach((l) => l());
  }

  dispose() {
    this.disposed = true;
    if (this.captureTimer) clearTimeout(this.captureTimer);
    this.offs.forEach((o) => o());
    this.dirtyListeners.clear();
  }

  /** Copies the canvas into the store if it changed. Always runs before saving or leaving the slide. */
  captureNow() {
    if (this.captureTimer) clearTimeout(this.captureTimer);
    this.captureTimer = null;
    if (!this.pendingCapture || this.disposed) return;
    this.pendingCapture = false;
    if (this.store.indexOf(this.loadedId) < 0) return;
    const doc = this.engine.getStoredDocument();
    this.store.updateContent(this.loadedId, { canvas_json: doc.canvas_json, background_color: doc.background_color }, { dirty: false });
  }

  /* ---------------------------------------------------------------- loading the active slide */

  /** Makes the canvas show the store's active slide. Safe to call repeatedly; calls queue. */
  private sync(force = false): Promise<void> {
    this.chain = this.chain.then(async () => {
      if (this.disposed) return;
      let first = true;
      while (!this.disposed && (this.loadedId !== this.store.active.id || (force && first))) {
        first = false;
        if (this.store.indexOf(this.loadedId) >= 0 && !force) {
          this.captureNow();
          this.store.setHistory(this.loadedId, this.engine.currentHistory());
        }
        const target = this.store.active;
        const { width, height } = this.store.getState();
        await this.engine.load(
          { canvas_json: target.canvas_json, canvas_width: width, canvas_height: height, background_color: target.background_color },
          force ? undefined : this.store.getHistory(target.id),
        );
        this.loadedId = target.id;
      }
    }).catch(() => undefined);
    return this.chain;
  }

  /* ---------------------------------------------------------------- commands */

  goTo(id: string) {
    this.captureNow();
    this.store.setActive(id);
    return this.sync();
  }
  goToIndex(i: number) {
    const slides = this.store.getState().slides;
    const target = slides[Math.max(0, Math.min(slides.length - 1, i))];
    return target ? this.goTo(target.id) : Promise.resolve();
  }
  step(delta: -1 | 1) {
    return this.goToIndex(this.store.indexOf(this.store.getState().activeId) + delta);
  }

  addSlide(layout: LayoutId) {
    this.captureNow();
    this.store.addSlide(layout, this.store.getState().activeId);
    return this.sync();
  }
  duplicateSlide(id: string) {
    this.captureNow();
    this.store.duplicateSlide(id);
    return this.sync();
  }
  deleteSlide(id: string) {
    this.captureNow();
    this.store.deleteSlide(id);
    return this.sync();
  }

  /** Resizes every slide (content optionally scaled to fit) and reloads the canvas. Not undoable. */
  resize(width: number, height: number, scaleContent: boolean) {
    this.captureNow();
    this.store.resize(width, height, scaleContent);
    return this.sync(true);
  }

  /** After a conflict: replace the whole deck with the server's version. */
  replaceAll(doc: Parameters<DeckStore["load"]>[0]) {
    this.pendingCapture = false;
    this.store.load(doc);
    this.loadedId = "";
    return this.sync(true).then(() => undefined);
  }
}
