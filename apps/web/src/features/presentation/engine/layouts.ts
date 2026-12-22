import type { CanvasJson } from "@/types/api";

export type LayoutId = "blank" | "title" | "title-content" | "section" | "two-column";

export interface SlideLayout {
  id: LayoutId;
  label: string;
  /** Tiny schematic for the layout picker, in a 16x9 box: [x, y, w, h, kind]. */
  glyph: [number, number, number, number, "title" | "text" | "bar"][];
}

export const LAYOUTS: SlideLayout[] = [
  { id: "blank", label: "Blank", glyph: [] },
  { id: "title", label: "Title", glyph: [[2, 3.5, 12, 2.2, "title"], [2, 6.4, 8, 1, "text"], [2, 1.8, 3, 0.6, "bar"]] },
  { id: "title-content", label: "Title & content", glyph: [[1.5, 1.2, 10, 1.6, "title"], [1.5, 3.6, 13, 0.8, "text"], [1.5, 5, 13, 0.8, "text"], [1.5, 6.4, 9, 0.8, "text"]] },
  { id: "section", label: "Section header", glyph: [[1.5, 3.4, 11, 2, "title"], [1.5, 6.2, 6, 0.9, "text"], [0, 0, 0.8, 9, "bar"]] },
  { id: "two-column", label: "Two columns", glyph: [[1.5, 1.2, 10, 1.6, "title"], [1.5, 3.6, 6, 4, "text"], [8.5, 3.6, 6, 4, "text"]] },
];

const INK = "#11152B";
const MUTED = "#59647B";
const ACCENT = "#7565F5";
const FABRIC_VERSION = "6.9.1";

let counter = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function base(name: string, left: number, top: number, prefix: string) {
  return { version: FABRIC_VERSION, originX: "left", originY: "top", left: Math.round(left), top: Math.round(top), angle: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, opacity: 1, visible: true, stroke: null, strokeWidth: 0, strokeUniform: true, id: uid(prefix), name };
}

function text(content: string, name: string, x: number, y: number, w: number, size: number, fill: string, weight = 400): Record<string, unknown> {
  return {
    ...base(name, x, y, "text"), type: "Textbox", text: content, width: Math.round(w), fontSize: Math.round(size), fill, fontFamily: "Inter", fontWeight: weight, fontStyle: "normal",
    textAlign: "left", charSpacing: 0, lineHeight: 1.15, underline: false, linethrough: false, styles: [], splitByGrapheme: false,
  };
}

function bar(name: string, x: number, y: number, w: number, h: number, fill: string): Record<string, unknown> {
  return { ...base(name, x, y, "rect"), type: "Rect", width: Math.round(w), height: Math.round(h), fill, rx: 0, ry: 0 };
}

/** Real, editable objects positioned relative to the slide size, so layouts work at any slide dimensions. */
export function buildLayout(id: LayoutId, width: number, height: number): CanvasJson {
  const W = width, H = height;
  const mx = W * 0.075;
  const full = W - mx * 2;
  const objects: Record<string, unknown>[] = [];
  switch (id) {
    case "title":
      objects.push(bar("Accent bar", mx, H * 0.3, W * 0.08, Math.max(6, H * 0.01), ACCENT));
      objects.push(text("Presentation title", "Title", mx, H * 0.36, full * 0.8, H * 0.12, INK, 700));
      objects.push(text("Subtitle or presenter", "Subtitle", mx, H * 0.6, full * 0.6, H * 0.045, MUTED));
      break;
    case "title-content":
      objects.push(text("Slide title", "Title", mx, H * 0.1, full, H * 0.085, INK, 700));
      objects.push(text("Add your key points here.\nKeep each one short.", "Content", mx, H * 0.3, full, H * 0.05, MUTED));
      break;
    case "section":
      objects.push(bar("Side bar", 0, 0, W * 0.03, H, ACCENT));
      objects.push(text("Section title", "Title", mx, H * 0.38, full * 0.8, H * 0.11, INK, 700));
      objects.push(text("Section summary", "Subtitle", mx, H * 0.62, full * 0.55, H * 0.04, MUTED));
      break;
    case "two-column": {
      const col = (full - W * 0.04) / 2;
      objects.push(text("Slide title", "Title", mx, H * 0.1, full, H * 0.085, INK, 700));
      objects.push(text("Left column", "Left column", mx, H * 0.3, col, H * 0.045, MUTED));
      objects.push(text("Right column", "Right column", mx + col + W * 0.04, H * 0.3, col, H * 0.045, MUTED));
      break;
    }
    case "blank":
      break;
  }
  return { version: FABRIC_VERSION, objects };
}

export const isLayoutId = (v: string): v is LayoutId => LAYOUTS.some((l) => l.id === v);
