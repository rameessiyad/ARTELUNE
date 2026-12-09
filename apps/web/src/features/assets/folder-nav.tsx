"use client";

import { motion } from "framer-motion";
import { Folder, FolderPlus, Images, MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { AssetFolder } from "@/types/api";
import type { AssetFilters } from "./filters";
import { flattenFolders } from "./folder-tree";

const menuItem = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors hover:bg-hover";

function NavButton({ active, onClick, icon, label, count, depth = 0, trailing }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; count?: number; depth?: number; trailing?: React.ReactNode }) {
  return (
    <div className="group relative flex items-center">
      <button
        onClick={onClick}
        aria-current={active ? "true" : undefined}
        style={{ paddingLeft: 12 + depth * 14 }}
        className={cn("relative flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md pr-2 text-sm transition-colors", active ? "font-medium text-foreground" : "text-muted hover:bg-hover hover:text-foreground")}
      >
        {active && <motion.span layoutId="folder-active" transition={transitions.base} className="absolute inset-0 rounded-md bg-primary-soft" />}
        <span className={cn("relative shrink-0", active && "text-primary")}>{icon}</span>
        <span className="relative truncate">{label}</span>
        {count !== undefined && <span className="relative ml-auto text-xs tabular-nums text-muted">{count}</span>}
      </button>
      {trailing}
    </div>
  );
}

interface Props {
  filters: AssetFilters;
  folders: AssetFolder[];
  onSelect: (f: Pick<AssetFilters, "folder" | "favorites">) => void;
  onNewFolder: (parentId?: string) => void;
  onRename: (f: AssetFolder) => void;
  onDelete: (f: AssetFolder) => void;
  className?: string;
}

/** Folder browser: All assets, Favorites, Unfiled, then the (nestable) folders. */
export function FolderNav({ filters, folders, onSelect, onNewFolder, onRename, onDelete, className }: Props) {
  const { folder, favorites } = filters;
  return (
    <nav aria-label="Asset folders" className={cn("space-y-0.5", className)}>
      <NavButton active={!folder && !favorites} onClick={() => onSelect({ folder: undefined, favorites: false })} icon={<Images className="h-4 w-4" />} label="All assets" />
      <NavButton active={favorites} onClick={() => onSelect({ folder: undefined, favorites: true })} icon={<Star className="h-4 w-4" />} label="Favorites" />
      <NavButton active={folder === "root"} onClick={() => onSelect({ folder: "root", favorites: false })} icon={<Folder className="h-4 w-4" />} label="Unfiled" />
      <div className="!mt-3 flex items-center justify-between px-3 pb-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Folders</span>
        <button onClick={() => onNewFolder()} aria-label="New folder" className="rounded p-1 text-muted transition-colors hover:bg-hover hover:text-primary"><FolderPlus className="h-4 w-4" /></button>
      </div>
      {folders.length === 0 && <p className="px-3 py-2 text-xs text-muted">No folders yet.</p>}
      {flattenFolders(folders).map(({ folder: f, depth }) => (
        <NavButton
          key={f.id}
          depth={depth}
          active={folder === f.id}
          onClick={() => onSelect({ folder: f.id, favorites: false })}
          icon={<Folder className="h-4 w-4" />}
          label={f.name}
          count={f.asset_count}
          trailing={
            <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
              <Dropdown
                className="w-44"
                renderTrigger={({ toggle, open }) => (
                  <Button variant="ghost" size="sm" icon aria-label={`Actions for folder ${f.name}`} aria-expanded={open} onClick={toggle} className="h-7 w-7 bg-surface/80"><MoreHorizontal className="h-4 w-4" /></Button>
                )}
              >
                {(close) => (
                  <>
                    <button className={menuItem} onClick={() => { close(); onNewFolder(f.id); }}><FolderPlus className="h-4 w-4 text-muted" /> New subfolder</button>
                    <button className={menuItem} onClick={() => { close(); onRename(f); }}><Pencil className="h-4 w-4 text-muted" /> Rename</button>
                    <button className={`${menuItem} text-danger`} onClick={() => { close(); onDelete(f); }}><Trash2 className="h-4 w-4" /> Delete</button>
                  </>
                )}
              </Dropdown>
            </div>
          }
        />
      ))}
    </nav>
  );
}
