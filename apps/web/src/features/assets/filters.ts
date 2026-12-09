import type { Asset, AssetFileType, AssetSort } from "@/types/api";

export interface AssetFilters {
  q: string;
  fileType: AssetFileType | "all";
  /** undefined = everything, "root" = unfiled only, otherwise a folder id */
  folder: string | "root" | undefined;
  favorites: boolean;
  sort: AssetSort;
}

export const DEFAULT_FILTERS: AssetFilters = { q: "", fileType: "all", folder: undefined, favorites: false, sort: "newest" };
/** Does a freshly uploaded asset belong in the list the user is currently looking at? */
export function matchesFilters(a: Pick<Asset, "file_type" | "folder_id" | "is_favorite" | "name">, f: AssetFilters): boolean {
  if (f.q.trim() && !a.name.toLowerCase().includes(f.q.trim().toLowerCase())) return false;
  if (f.fileType !== "all" && a.file_type !== f.fileType) return false;
  if (f.favorites && !a.is_favorite) return false;
  if (f.folder === "root") return a.folder_id === null;
  if (f.folder) return a.folder_id === f.folder;
  return true;
}

