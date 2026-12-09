"use client";

import { motion } from "framer-motion";
import { Copy, Eye, FolderInput, MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Asset } from "@/types/api";
import { AssetThumb } from "./asset-thumb";
import { formatBytes } from "./validation";

const item = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors hover:bg-hover";

export interface AssetCardActions {
  onOpen: (a: Asset) => void;
  onRename: (a: Asset) => void;
  onDelete: (a: Asset) => void;
  onToggleFavorite: (a: Asset) => void;
  onCopyUrl: (a: Asset) => void;
  onMove: (a: Asset) => void;
}

/** Memoized so typing in the search box or loading more pages doesn't re-render every card. */
export const AssetCard = memo(function AssetCard({ asset, actions }: { asset: Asset; actions: AssetCardActions }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -3 }}
      transition={transitions.base}
      className="group relative overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-hover"
    >
      <button onClick={() => actions.onOpen(asset)} aria-label={`View ${asset.name}`} className="block w-full text-left">
        <AssetThumb asset={asset} className="aspect-square border-b border-border" />
        <div className="p-3">
          <p className="truncate text-sm font-medium" title={asset.name}>{asset.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted">{asset.file_type.toUpperCase()} · {formatBytes(asset.file_size)}{asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}</p>
        </div>
      </button>

      <div className="absolute left-2 top-2 flex gap-1.5">
        <Button
          variant="secondary" size="sm" icon aria-label={asset.is_favorite ? "Remove from favorites" : "Add to favorites"} aria-pressed={asset.is_favorite}
          onClick={() => actions.onToggleFavorite(asset)}
          className={cn("h-7 w-7 transition-opacity", asset.is_favorite ? "opacity-100" : "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100")}
        >
          <Star className={cn("h-3.5 w-3.5", asset.is_favorite && "fill-current text-accent")} />
        </Button>
      </div>
      <div className="absolute right-2 top-2 sm:opacity-0 sm:transition-opacity sm:focus-within:opacity-100 sm:group-hover:opacity-100">
        <Dropdown
          className="w-48"
          renderTrigger={({ toggle, open }) => (
            <Button variant="secondary" size="sm" icon aria-label={`Actions for ${asset.name}`} aria-expanded={open} onClick={toggle} className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
          )}
        >
          {(close) => (
            <>
              <button className={item} onClick={() => { close(); actions.onOpen(asset); }}><Eye className="h-4 w-4 text-muted" /> View details</button>
              <button className={item} onClick={() => { close(); actions.onRename(asset); }}><Pencil className="h-4 w-4 text-muted" /> Rename</button>
              <button className={item} onClick={() => { close(); actions.onMove(asset); }}><FolderInput className="h-4 w-4 text-muted" /> Move to folder</button>
              <button className={item} onClick={() => { close(); actions.onCopyUrl(asset); }}><Copy className="h-4 w-4 text-muted" /> Copy URL</button>
              <button className={`${item} text-danger`} onClick={() => { close(); actions.onDelete(asset); }}><Trash2 className="h-4 w-4" /> Delete</button>
            </>
          )}
        </Dropdown>
      </div>
    </motion.div>
  );
});
