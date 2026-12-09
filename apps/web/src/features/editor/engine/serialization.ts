import type { CanvasJson } from "@/types/api";

/** Custom properties we attach to Fabric objects and must round-trip through JSON. */
export const CUSTOM_PROPS = ["id", "name", "locked", "assetPath", "lockMovementX", "lockMovementY", "lockRotation", "lockScalingX", "lockScalingY", "hasControls"];

type Obj = Record<string, unknown>;

/**
 * Runtime JSON -> storable JSON. Image URLs are replaced by their storage-relative
 * `assetPath`, so saved designs don't depend on which host served the file.
 */
export function toStoredJson(runtime: CanvasJson): CanvasJson {
  return {
    ...runtime,
    objects: runtime.objects.map((o) => {
      const obj: Obj = { ...o };
      if (typeof obj.assetPath === "string") obj.src = obj.assetPath;
      delete obj.crossOrigin; // always re-applied on load
      return obj;
    }),
  };
}

/** Stored JSON -> runtime JSON: resolves asset URLs and enables CORS so export isn't tainted. */
export function fromStoredJson(stored: CanvasJson, resolveUrl: (path: string) => string): CanvasJson {
  return {
    ...stored,
    objects: (stored.objects ?? []).map((o) => {
      const obj: Obj = { ...o };
      if (String(obj.type).toLowerCase() === "image" && typeof obj.src === "string") {
        obj.assetPath ??= obj.src;
        obj.src = resolveUrl(obj.assetPath as string);
        obj.crossOrigin = "anonymous";
      }
      return obj;
    }),
  };
}

/** Font families referenced by text objects, so they can be loaded before the first render. */
export function collectFontFamilies(json: CanvasJson): string[] {
  const set = new Set<string>();
  for (const o of json.objects ?? []) if (typeof o.fontFamily === "string") set.add(o.fontFamily);
  return [...set];
}