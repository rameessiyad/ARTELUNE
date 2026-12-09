import type { AssetFolder } from "@/types/api";

export interface FolderNode { folder: AssetFolder; depth: number }

/** Flattens folders into display order (parents before children, siblings A–Z) with their nesting depth. */
export function flattenFolders(folders: AssetFolder[]): FolderNode[] {
  const byParent = new Map<string | null, AssetFolder[]>();
  for (const f of folders) {
    const list = byParent.get(f.parent_folder_id) ?? [];
    list.push(f);
    byParent.set(f.parent_folder_id, list);
  }
  const out: FolderNode[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const f of (byParent.get(parent) ?? []).sort((a, b) => a.name.localeCompare(b.name))) {
      out.push({ folder: f, depth });
      walk(f.id, depth + 1);
    }
  };
  walk(null, 0);
  // Orphans (parent not in the list) are still shown at the top level rather than disappearing.
  const seen = new Set(out.map((n) => n.folder.id));
  for (const f of folders) if (!seen.has(f.id)) out.push({ folder: f, depth: 0 });
  return out;
}
