import type { CanvasJson } from "@/types/api";

export interface Size { width: number; height: number }

/** Uniform "contain" fit of one slide size into another: scale factor plus the offset that centres the content. */
export function fitTransform(from: Size, to: Size) {
  const s = Math.min(to.width / from.width, to.height / from.height);
  return { s, dx: (to.width - from.width * s) / 2, dy: (to.height - from.height * s) / 2 };
}

/**
 * Scales stored slide content to a new slide size (used when the deck is resized with "scale content").
 * A uniform similarity transform keeps rotation and proportions intact; objects use top-left origins.
 */
export function scaleCanvasJson(json: CanvasJson, from: Size, to: Size): CanvasJson {
  const { s, dx, dy } = fitTransform(from, to);
  if (s === 1 && dx === 0 && dy === 0) return json;
  const r = (n: number) => Math.round(n * 100) / 100;
  return {
    ...json,
    objects: (json.objects ?? []).map((o) => {
      const num = (k: string, d: number) => (typeof o[k] === "number" ? (o[k] as number) : d);
      return {
        ...o,
        left: r(num("left", 0) * s + dx),
        top: r(num("top", 0) * s + dy),
        scaleX: r(num("scaleX", 1) * s * 1e4) / 1e4,
        scaleY: r(num("scaleY", 1) * s * 1e4) / 1e4,
        ...(typeof o.strokeWidth === "number" ? { strokeWidth: r(o.strokeWidth * s) } : {}),
      };
    }),
  };
}
