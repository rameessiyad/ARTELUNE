/** Pure viewport math. The artboard keeps its design size; only this transform changes. */
export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 8;
export const ZOOM_STEPS = [0.05, 0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8];

export type Vpt = [number, number, number, number, number, number];

export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/** Zoom that fits the artboard inside the viewport with padding (never above 400%). */
export function fitZoom(viewW: number, viewH: number, artW: number, artH: number, padding = 72): number {
  const availW = Math.max(viewW - padding * 2, 50);
  const availH = Math.max(viewH - padding * 2, 50);
  return clampZoom(Math.min(availW / artW, availH / artH, 4));
}

/** Transform that centers the artboard at the given zoom. */
export function centeredVpt(viewW: number, viewH: number, artW: number, artH: number, zoom: number): Vpt {
  return [zoom, 0, 0, zoom, (viewW - artW * zoom) / 2, (viewH - artH * zoom) / 2];
}

/** Zooms while keeping the design point under `point` (screen px) fixed, like Figma/Canva. */
export function zoomAtPoint(vpt: Vpt, point: { x: number; y: number }, nextZoom: number): Vpt {
  const z = clampZoom(nextZoom);
  const designX = (point.x - vpt[4]) / vpt[0];
  const designY = (point.y - vpt[5]) / vpt[3];
  return [z, 0, 0, z, point.x - designX * z, point.y - designY * z];
}

/** Next preset zoom step in the given direction. */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  const eps = 1e-3;
  if (direction === 1) return ZOOM_STEPS.find((s) => s > zoom + eps) ?? MAX_ZOOM;
  return [...ZOOM_STEPS].reverse().find((s) => s < zoom - eps) ?? MIN_ZOOM;
}

/** Screen point -> design coordinates. */
export const toDesignPoint = (vpt: Vpt, x: number, y: number) => ({ x: (x - vpt[4]) / vpt[0], y: (y - vpt[5]) / vpt[3] });