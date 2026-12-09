/** Client-side pre-checks for instant feedback. The API re-validates everything by file content. */
export const MAX_UPLOAD_MB = 10;
export const MAX_SVG_KB = 512;
export const ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg";
export const TYPE_LABEL = "PNG, JPEG, WebP or SVG";

const MIME_BY_EXT: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" };

export function validateAssetFile(file: { name: string; type: string; size: number }): string | null {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  const expected = MIME_BY_EXT[ext];
  if (!expected || (file.type && file.type !== expected && file.type !== "application/octet-stream")) return `Unsupported file type. Use ${TYPE_LABEL}.`;
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `File is too large (max ${MAX_UPLOAD_MB} MB).`;
  if (ext === "svg" && file.size > MAX_SVG_KB * 1024) return `SVG files can be at most ${MAX_SVG_KB} KB.`;
  return null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export const FILE_TYPE_OPTIONS = [
  { value: "all", label: "All types" },
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPEG" },
  { value: "webp", label: "WebP" },
  { value: "svg", label: "SVG" },
] as const;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "size", label: "Largest first" },
] as const;
