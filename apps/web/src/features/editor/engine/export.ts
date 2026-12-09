import { Rect, StaticCanvas } from "fabric";
import { loadFonts } from "./fonts";
import { collectFontFamilies } from "./serialization";
import type { RuntimeDocument } from "./types";

export const EXPORT_SCALES = [1, 2, 3, 4] as const;
const MAX_SIDE = 8192;
const MAX_PIXELS = 64_000_000;

export class ExportError extends Error {}

export function exportSize(doc: Pick<RuntimeDocument, "width" | "height">, scale: number) {
  return { width: Math.round(doc.width * scale), height: Math.round(doc.height * scale) };
}

/** Throws ExportError with a user-friendly message if the browser can't allocate this canvas. */
export function assertExportable(doc: Pick<RuntimeDocument, "width" | "height">, scale: number) {
  const { width, height } = exportSize(doc, scale);
  if (Math.max(width, height) > MAX_SIDE || width * height > MAX_PIXELS) {
    throw new ExportError(`${width} × ${height}px is too large to export. Choose a smaller size.`);
  }
}

/**
 * Renders a PNG from the serialized document on an offscreen StaticCanvas.
 * It is independent of the editor's zoom/pan and always covers exactly the artboard.
 */
export async function renderPng(doc: RuntimeDocument, opts: { scale: number; transparent: boolean }): Promise<Blob> {
  assertExportable(doc, opts.scale);
  const { width, height } = exportSize(doc, opts.scale);
  const el = document.createElement("canvas");
  const canvas = new StaticCanvas(el, { width, height, enableRetinaScaling: false, renderOnAddRemove: false });
  try {
    await loadFonts(collectFontFamilies(doc.json));
    await canvas.loadFromJSON(doc.json);
    if (!opts.transparent && doc.background !== "transparent") {
      canvas.insertAt(0, new Rect({ left: 0, top: 0, width: doc.width, height: doc.height, fill: doc.background, selectable: false, evented: false }));
    }
    canvas.setViewportTransform([opts.scale, 0, 0, opts.scale, 0, 0]);
    canvas.renderAll();
    return await new Promise<Blob>((resolve, reject) =>
      el.toBlob((b) => (b ? resolve(b) : reject(new ExportError("The browser could not create the image."))), "image/png"),
    );
  } catch (err) {
    if (err instanceof ExportError) throw err;
    // A tainted canvas (image served without CORS headers) throws a SecurityError here.
    throw new ExportError("Export failed. An image on the canvas may be blocked by the browser; try re-uploading it.");
  } finally {
    void canvas.dispose();
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}