import { History } from "@/features/editor/engine/history";
import type { CanvasJson, Presentation, PresentationSavePayload } from "@/types/api";
import { buildLayout, type LayoutId } from "./layouts";
import { scaleCanvasJson } from "./scale";

export const MAX_SLIDES = 200;

export interface DeckSlide {
  id: string;
  layout: string;
  canvas_json: CanvasJson;
  background_color: string;
  notes: string;
  is_hidden: boolean;
  /** Bumps whenever the slide's appearance changes; thumbnails re-render on it. */
  thumbRev: number;
}

export interface DeckState {
  slides: DeckSlide[];
  activeId: string;
  width: number;
  height: number;
}

const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); });

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export interface SaveSnapshot {
  body: Omit<PresentationSavePayload, "base_version">;
  /** Content revision of every slide whose content was included; passed back to `markSaved`. */
  revs: Record<string, number>;
}

/**
 * Framework-free deck model: slide order, per-slide metadata and content, and dirty tracking.
 * It never touches the canvas; `DeckController` moves content between the store and the editor engine.
 * Saves send metadata + order always, and canvas content only for slides changed since their last confirmed save.
 */
export class DeckStore {
  private state: DeckState;
  private listeners = new Set<() => void>();
  private dirtyListeners = new Set<() => void>();
  private contentRev = new Map<string, number>();
  private savedRev = new Map<string, number>();
  private revCounter = 0;
  /** Per-slide undo stacks (session only). Dropped whenever content is changed from outside the canvas. */
  private histories = new Map<string, History>();

  constructor(doc: Pick<Presentation, "slides" | "slide_width" | "slide_height">) {
    this.state = { slides: [], activeId: "", width: doc.slide_width, height: doc.slide_height };
    this.load(doc);
  }

  /** Replaces everything with server data (initial load, or after a conflict reload). Marks all slides saved. */
  load(doc: Pick<Presentation, "slides" | "slide_width" | "slide_height">) {
    this.contentRev.clear();
    this.savedRev.clear();
    this.histories.clear();
    const slides = doc.slides.map((s) => ({ ...s, canvas_json: s.canvas_json ?? { objects: [] }, thumbRev: 0 }));
    this.state = { slides, activeId: slides[0]?.id ?? "", width: doc.slide_width, height: doc.slide_height };
    this.emit();
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  /** Fires on every change that needs saving (the autosave controller listens here). */
  onDirty = (fn: () => void) => {
    this.dirtyListeners.add(fn);
    return () => this.dirtyListeners.delete(fn);
  };
  getState = () => this.state;

  private emit() {
    this.listeners.forEach((l) => l());
  }
  private set(next: Partial<DeckState>, dirty: boolean) {
    this.state = { ...this.state, ...next };
    this.emit();
    if (dirty) this.dirtyListeners.forEach((l) => l());
  }
  private touchContent(id: string) {
    this.contentRev.set(id, ++this.revCounter);
  }

  get active(): DeckSlide {
    return this.state.slides.find((s) => s.id === this.state.activeId) ?? this.state.slides[0]!;
  }
  indexOf(id: string) {
    return this.state.slides.findIndex((s) => s.id === id);
  }
  getHistory(id: string): History | undefined {
    return this.histories.get(id);
  }
  setHistory(id: string, h: History) {
    this.histories.set(id, h);
  }

  /* ---------------------------------------------------------------- selection */
  setActive(id: string) {
    if (id === this.state.activeId || this.indexOf(id) < 0) return;
    this.set({ activeId: id }, false);
  }

  /* ---------------------------------------------------------------- structure */
  addSlide(layout: LayoutId = "blank", afterId?: string): DeckSlide {
    if (this.state.slides.length >= MAX_SLIDES) throw new Error(`A presentation can have at most ${MAX_SLIDES} slides`);
    const slide: DeckSlide = {
      id: uuid(), layout, canvas_json: buildLayout(layout, this.state.width, this.state.height),
      background_color: this.active?.background_color ?? "#FFFFFF", notes: "", is_hidden: false, thumbRev: 1,
    };
    this.touchContent(slide.id);
    const at = (afterId ? this.indexOf(afterId) : this.state.slides.length - 1) + 1;
    const slides = [...this.state.slides.slice(0, at), slide, ...this.state.slides.slice(at)];
    this.set({ slides, activeId: slide.id }, true);
    return slide;
  }

  duplicateSlide(id: string): DeckSlide | null {
    const i = this.indexOf(id);
    if (i < 0 || this.state.slides.length >= MAX_SLIDES) return null;
    const src = this.state.slides[i]!;
    const copy: DeckSlide = { ...clone(src), id: uuid(), thumbRev: 1 };
    this.touchContent(copy.id);
    const slides = [...this.state.slides.slice(0, i + 1), copy, ...this.state.slides.slice(i + 1)];
    this.set({ slides, activeId: copy.id }, true);
    return copy;
  }

  /** The last remaining slide cannot be deleted. Returns the slide that becomes active. */
  deleteSlide(id: string): DeckSlide | null {
    const i = this.indexOf(id);
    if (i < 0 || this.state.slides.length <= 1) return null;
    const slides = this.state.slides.filter((s) => s.id !== id);
    this.contentRev.delete(id);
    this.savedRev.delete(id);
    this.histories.delete(id);
    const activeId = this.state.activeId === id ? slides[Math.min(i, slides.length - 1)]!.id : this.state.activeId;
    this.set({ slides, activeId }, true);
    return slides.find((s) => s.id === activeId)!;
  }

  reorder(ids: string[]) {
    const byId = new Map(this.state.slides.map((s) => [s.id, s]));
    if (ids.length !== byId.size || ids.some((id) => !byId.has(id))) return;
    if (ids.every((id, i) => this.state.slides[i]!.id === id)) return;
    this.set({ slides: ids.map((id) => byId.get(id)!) }, true);
  }

  move(id: string, delta: -1 | 1) {
    const ids = this.state.slides.map((s) => s.id);
    const i = ids.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    this.reorder(ids);
  }

  /* ---------------------------------------------------------------- content & metadata */
  updateMeta(id: string, patch: Partial<Pick<DeckSlide, "notes" | "is_hidden" | "layout">>) {
    this.set({ slides: this.state.slides.map((s) => (s.id === id ? { ...s, ...patch } : s)) }, true);
  }

  /**
   * Stores content captured from the canvas. `dirty: false` is for captures of edits that already raised the
   * dirty signal (the engine's own change event), so the autosave isn't asked to run twice for one edit.
   */
  updateContent(id: string, content: { canvas_json: CanvasJson; background_color: string }, opts: { dirty?: boolean } = {}) {
    if (this.indexOf(id) < 0) return;
    this.touchContent(id);
    this.set({ slides: this.state.slides.map((s) => (s.id === id ? { ...s, ...content, thumbRev: s.thumbRev + 1 } : s)) }, opts.dirty ?? true);
  }

  /** Resizes every slide. With `scaleContent` the artwork is fitted and centred in the new size. History is reset. */
  resize(width: number, height: number, scaleContent: boolean) {
    const from = { width: this.state.width, height: this.state.height };
    const slides = this.state.slides.map((s) => {
      this.touchContent(s.id);
      return { ...s, canvas_json: scaleContent ? scaleCanvasJson(s.canvas_json, from, { width, height }) : s.canvas_json, thumbRev: s.thumbRev + 1 };
    });
    this.histories.clear();
    this.set({ slides, width, height }, true);
  }

  /* ---------------------------------------------------------------- persistence */
  buildSave(): SaveSnapshot {
    const revs: Record<string, number> = {};
    const slides = this.state.slides.map((s) => {
      const rev = this.contentRev.get(s.id) ?? 0;
      const send = rev > (this.savedRev.get(s.id) ?? 0);
      if (send) revs[s.id] = rev;
      return {
        id: s.id, layout: s.layout, background_color: s.background_color, notes: s.notes, is_hidden: s.is_hidden,
        ...(send ? { canvas_json: s.canvas_json } : {}),
      };
    });
    return { body: { slide_width: this.state.width, slide_height: this.state.height, slides }, revs };
  }

  /** Marks content as persisted, but only up to the revision that was actually sent. */
  markSaved(revs: Record<string, number>) {
    for (const [id, rev] of Object.entries(revs)) if (rev > (this.savedRev.get(id) ?? 0)) this.savedRev.set(id, rev);
  }
}
