import type { LayerItem } from "./layers";

export type ObjectKind = "text" | "rect" | "ellipse" | "triangle" | "line" | "polygon" | "image" | "multi";
export type ShapeKind = "rect" | "circle" | "triangle" | "line" | "polygon";
export type TextPreset = "heading" | "subheading" | "body";
export type ImageMask = "none" | "rounded" | "circle";

/** Immutable view of the current selection for the React properties panel. */
export interface SelectionSnapshot {
  ids: string[];
  count: number;
  kind: ObjectKind | null;
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
  locked: boolean;
  text: { fontFamily: string; fontSize: number; bold: boolean; italic: boolean; underline: boolean; align: string; charSpacing: number; lineHeight: number } | null;
  imageMask: ImageMask;
}

export interface ArtboardSnapshot {
  width: number;
  height: number;
  background: string;
}

export interface ViewportSnapshot {
  zoom: number;
}

export interface HistorySnapshot {
  canUndo: boolean;
  canRedo: boolean;
}

export type Topic = "selection" | "layers" | "viewport" | "history" | "artboard" | "document";

export interface EditorSnapshots {
  selection: SelectionSnapshot;
  layers: LayerItem[];
  viewport: ViewportSnapshot;
  history: HistorySnapshot;
  artboard: ArtboardSnapshot;
}

export interface RuntimeDocument {
  json: { version?: string; objects: Record<string, unknown>[] };
  width: number;
  height: number;
  background: string;
}