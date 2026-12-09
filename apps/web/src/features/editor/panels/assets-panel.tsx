"use client";

import { ExternalLink, Search, Star, Upload } from "lucide-react";
import Link from "next/link";
import { memo, useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { AssetThumb } from "@/features/assets/asset-thumb";
import { flattenFolders } from "@/features/assets/folder-tree";
import { useAssetLibrary } from "@/features/assets/use-asset-library";
import { ACCEPT, FILE_TYPE_OPTIONS, MAX_UPLOAD_MB, TYPE_LABEL } from "@/features/assets/validation";
import { cn } from "@/lib/utils";
import type { Asset } from "@/types/api";
import { resolveAssetUrl } from "@/lib/api/assets";
import { useEditor } from "../editor-context";

const Tile = memo(function Tile({ asset, onPick, busy }: { asset: Asset; onPick: (a: Asset) => void; busy: boolean }) {
  return (
    <button
      onClick={() => onPick(asset)}
      disabled={busy}
      title={`Add “${asset.name}” to the canvas`}
      aria-label={`Add ${asset.name} to the canvas`}
      className="group relative aspect-square overflow-hidden rounded-md border border-border bg-background transition-[border-color,box-shadow] hover:border-selected hover:shadow-select focus-visible:border-selected disabled:opacity-60"
    >
      <AssetThumb asset={asset} className="h-full w-full" />
      <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">{asset.name}</span>
    </button>
  );
});

/** The editor's asset browser. Uses the same library hook as /assets; inserting goes through the engine's addImage. */
export function AssetsPanel() {
  const { engine, workspaceId } = useEditor();
  const lib = useAssetLibrary(workspaceId, 24);
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [placing, setPlacing] = useState(false);
  const { filters, patch } = lib;

  const place = useCallback(async (a: Asset) => {
    setPlacing(true);
    try {
      await engine.addImage(resolveAssetUrl(a.asset_url), a.asset_url, a.name);
    } catch {
      toast.error("Couldn't add that image to the canvas. It may have been deleted.");
    } finally {
      setPlacing(false);
    }
  }, [engine, toast]);

  const handleFiles = useCallback(async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const asset = await lib.upload(file);
    if (asset) await place(asset);
  }, [lib, place]);

  const folderValue = filters.folder ?? "";

  return (
    <div className="space-y-3 p-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void handleFiles(e.dataTransfer.files); }}
        className={cn("rounded-lg border border-dashed p-3 text-center transition-colors", dragging ? "border-selected bg-selected-soft" : "border-border bg-background")}
      >
        <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} />
        <Button onClick={() => input.current?.click()} loading={lib.uploading > 0} className="w-full" size="sm">
          {lib.uploading === 0 && <Upload className="h-4 w-4" />} {lib.uploading > 0 ? "Uploading…" : "Upload & add"}
        </Button>
        <p className="mt-2 text-[11px] leading-snug text-muted">or drop a file · {TYPE_LABEL} · up to {MAX_UPLOAD_MB} MB</p>
      </div>

      <div className="flex gap-1.5">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search assets</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <Input type="search" value={filters.q} onChange={(e) => patch({ q: e.target.value })} placeholder="Search assets" className="h-8 pl-8 text-xs" />
        </label>
        <Button variant={filters.favorites ? "primary" : "secondary"} size="sm" icon aria-label="Show favorites only" aria-pressed={filters.favorites} onClick={() => patch({ favorites: !filters.favorites })} className="h-8 w-8 shrink-0">
          <Star className={cn("h-3.5 w-3.5", filters.favorites && "fill-current")} />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Select aria-label="Folder" value={folderValue} onChange={(e) => patch({ folder: e.target.value || undefined })} className="h-8 w-full text-xs">
          <option value="">All folders</option>
          <option value="root">Unfiled</option>
          {flattenFolders(lib.folders).map(({ folder, depth }) => <option key={folder.id} value={folder.id}>{" ".repeat(depth)}{folder.name}</option>)}
        </Select>
        <Select aria-label="File type" value={filters.fileType} onChange={(e) => patch({ fileType: e.target.value as typeof filters.fileType })} className="h-8 w-full text-xs">
          {FILE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </div>

      {lib.status === "loading" && lib.items.length === 0 ? (
        <div className="grid grid-cols-2 gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-square rounded-md" />)}</div>
      ) : lib.status === "error" ? (
        <div className="rounded-md bg-background px-3 py-5 text-center text-xs text-muted">Couldn&apos;t load your assets. <button onClick={lib.reload} className="font-medium text-primary hover:underline">Retry</button></div>
      ) : lib.items.length === 0 ? (
        <p className="rounded-md bg-background px-3 py-6 text-center text-xs leading-relaxed text-muted">
          {filters.q || filters.favorites || filters.folder || filters.fileType !== "all" ? "No assets match these filters." : "No assets yet. Upload an image and it will be saved to your library for reuse."}
        </p>
      ) : (
        <>
          <div className={cn("grid grid-cols-2 gap-2", lib.status === "loading" && "opacity-60")}>
            {lib.items.map((a) => <Tile key={a.id} asset={a} onPick={place} busy={placing} />)}
          </div>
          {lib.hasMore && <Button variant="secondary" size="sm" className="w-full" onClick={() => void lib.loadMore()} loading={lib.loadingMore}>Load more</Button>}
        </>
      )}
      <Link href="/assets" target="_blank" className="flex items-center justify-center gap-1.5 pt-1 text-xs text-muted transition-colors hover:text-primary">
        Manage library <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}
