"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Images, Loader2, Search, SearchX, Star, TriangleAlert, Upload } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { NameModal } from "@/components/ui/name-modal";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { resolveAssetUrl } from "@/lib/api/assets";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Asset, AssetFolder } from "@/types/api";
import { AssetCard, type AssetCardActions } from "./asset-card";
import { AssetDetailsModal } from "./asset-details-modal";
import { FolderNav } from "./folder-nav";
import { MoveAssetModal } from "./move-asset-modal";
import { useAssetLibrary } from "./use-asset-library";
import { ACCEPT, FILE_TYPE_OPTIONS, MAX_UPLOAD_MB, SORT_OPTIONS, TYPE_LABEL } from "./validation";

const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4";

export function AssetsView() {
  const { current, status } = useWorkspace();
  const lib = useAssetLibrary(current?.id);
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [details, setDetails] = useState<Asset | null>(null);
  const [renaming, setRenaming] = useState<Asset | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const [moving, setMoving] = useState<Asset | null>(null);
  const [folderDialog, setFolderDialog] = useState<{ mode: "create"; parentId?: string } | { mode: "rename"; folder: AssetFolder } | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<AssetFolder | null>(null);

  const { filters, patch, items } = lib;
  const filtering = !!filters.q.trim() || filters.fileType !== "all" || filters.favorites || !!filters.folder;

  const copyUrl = useCallback(async (a: Asset) => {
    try { await navigator.clipboard.writeText(resolveAssetUrl(a.asset_url)); toast.success("Asset URL copied"); } catch { toast.error("Couldn't access the clipboard"); }
  }, [toast]);

  const toggleFavorite = useCallback(async (a: Asset) => {
    const updated = await lib.updateAsset(a.id, { is_favorite: !a.is_favorite });
    setDetails((d) => (d && updated && d.id === a.id ? updated : d));
  }, [lib]);

  // Stable callbacks object so memoized cards don't re-render when unrelated state changes.
  const actions: AssetCardActions = useRef({} as AssetCardActions).current;
  Object.assign(actions, { onOpen: setDetails, onRename: setRenaming, onDelete: setDeleting, onToggleFavorite: toggleFavorite, onCopyUrl: copyUrl, onMove: setMoving });

  if (status === "loading") return <Skeleton className="h-64 w-full rounded-lg" />;
  if (!current) return <EmptyState icon={<TriangleAlert className="h-6 w-6" />} title="No workspace" description="Create or join a workspace to manage assets." />;

  return (
    <div
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files.length) void lib.uploadMany(e.dataTransfer.files); }}
      className="relative"
    >
      <PageHeader
        title="Assets"
        description="Your reusable images and graphics, shared across every design in this workspace."
        action={
          <>
            <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { if (e.target.files) void lib.uploadMany(e.target.files); e.target.value = ""; }} />
            <Button onClick={() => input.current?.click()} loading={lib.uploading > 0}>{lib.uploading === 0 && <Upload className="h-4 w-4" />} {lib.uploading > 0 ? "Uploading…" : "Upload assets"}</Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Card className="h-fit max-h-72 overflow-y-auto p-2 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)]">
          <FolderNav
            filters={filters}
            folders={lib.folders}
            onSelect={patch}
            onNewFolder={(parentId) => setFolderDialog({ mode: "create", parentId })}
            onRename={(folder) => setFolderDialog({ mode: "rename", folder })}
            onDelete={setDeletingFolder}
          />
        </Card>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className="relative min-w-48 flex-1">
              <span className="sr-only">Search assets</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input type="search" value={filters.q} onChange={(e) => patch({ q: e.target.value })} placeholder="Search assets…" className="h-9 bg-surface pl-9" />
            </label>
            <Select aria-label="File type" value={filters.fileType} onChange={(e) => patch({ fileType: e.target.value as typeof filters.fileType })}>
              {FILE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
            <Select aria-label="Sort" value={filters.sort} onChange={(e) => patch({ sort: e.target.value as typeof filters.sort })}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>

          {lib.status === "loading" && items.length === 0 ? (
            <div className={GRID}>{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-lg" />)}</div>
          ) : lib.status === "error" ? (
            <EmptyState icon={<TriangleAlert className="h-6 w-6" />} title="Couldn't load assets" description="Check your connection and try again." action={<Button variant="secondary" onClick={lib.reload}>Retry</Button>} />
          ) : items.length === 0 ? (
            filtering ? (
              <EmptyState icon={filters.favorites ? <Star className="h-6 w-6" /> : <SearchX className="h-6 w-6" />} title={filters.favorites ? "No favorites yet" : "No matching assets"} description={filters.favorites ? "Star an asset to find it here quickly." : "Try a different search, type or folder."} action={<Button variant="secondary" onClick={() => patch({ q: "", fileType: "all", folder: undefined, favorites: false })}>Clear filters</Button>} />
            ) : (
              <EmptyState icon={<Images className="h-6 w-6" strokeWidth={1.75} />} title="No assets yet" description={`Upload ${TYPE_LABEL} files (up to ${MAX_UPLOAD_MB} MB) and reuse them in any design.`} action={<Button onClick={() => input.current?.click()}><ImagePlus className="h-4 w-4" /> Upload your first asset</Button>} />
            )
          ) : (
            <>
              <p className="mb-3 text-xs text-muted" aria-live="polite">{lib.total} {lib.total === 1 ? "asset" : "assets"}</p>
              <motion.div layout className={cn(GRID, lib.status === "loading" && "opacity-60 transition-opacity")}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {items.map((a) => <AssetCard key={a.id} asset={a} actions={actions} />)}
                </AnimatePresence>
              </motion.div>
              {lib.hasMore && (
                <div className="mt-6 flex justify-center">
                  <Button variant="secondary" onClick={() => void lib.loadMore()} loading={lib.loadingMore}>Load more</Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {dragging && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={transitions.fast} className="pointer-events-none fixed inset-0 z-[55] flex items-center justify-center bg-scrim backdrop-blur-sm">
            <div className="hairline-gradient flex flex-col items-center gap-2 rounded-lg border border-dashed border-primary bg-elevated px-12 py-10 shadow-glow">
              <Upload className="h-8 w-8 text-primary" />
              <p className="text-base font-semibold">Drop to upload</p>
              <p className="text-sm text-muted">{TYPE_LABEL} · up to {MAX_UPLOAD_MB} MB</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {lib.uploading > 0 && <Loader2 className="sr-only animate-spin" aria-label="Uploading" />}

      <AssetDetailsModal
        asset={details}
        folders={lib.folders}
        onClose={() => setDetails(null)}
        onRename={setRenaming}
        onDelete={setDeleting}
        onToggleFavorite={toggleFavorite}
        onMove={async (a, folderId) => { const u = await lib.updateAsset(a.id, { folder_id: folderId }); setDetails((d) => (d && u && d.id === a.id ? u : d)); }}
      />
      <NameModal
        open={!!renaming} title="Rename asset" label="Name" submitLabel="Save" maxLength={255} initialValue={renaming?.name} onClose={() => setRenaming(null)}
        onSubmit={async (name) => { if (!renaming) return; const u = await lib.updateAsset(renaming.id, { name }); setDetails((d) => (d && u && d.id === u.id ? u : d)); return !!u; }}
      />
      <MoveAssetModal asset={moving} folders={lib.folders} onClose={() => setMoving(null)} onMove={(a, folderId) => lib.updateAsset(a.id, { folder_id: folderId })} />
      <ConfirmModal
        open={!!deleting} title="Delete asset?" confirmLabel="Delete asset" onClose={() => setDeleting(null)}
        message={<><span className="font-medium text-foreground">{deleting?.name}</span> will be permanently deleted. Designs that already use it may lose the image. This can&apos;t be undone.</>}
        onConfirm={async () => { if (deleting && (await lib.removeAsset(deleting.id))) { setDetails(null); setDeleting(null); } }}
      />
      <NameModal
        open={!!folderDialog} maxLength={80} label="Folder name"
        title={folderDialog?.mode === "rename" ? "Rename folder" : "New folder"} submitLabel={folderDialog?.mode === "rename" ? "Save" : "Create folder"}
        initialValue={folderDialog?.mode === "rename" ? folderDialog.folder.name : ""} onClose={() => setFolderDialog(null)}
        onSubmit={async (name) => {
          if (!folderDialog) return;
          if (folderDialog.mode === "rename") return lib.renameFolder(folderDialog.folder.id, name);
          const f = await lib.createFolder(name, folderDialog.parentId);
          if (f) patch({ folder: f.id, favorites: false });
          return !!f;
        }}
      />
      <ConfirmModal
        open={!!deletingFolder} title="Delete folder?" confirmLabel="Delete folder" onClose={() => setDeletingFolder(null)}
        message={<><span className="font-medium text-foreground">{deletingFolder?.name}</span> and its subfolders will be deleted. The assets inside are kept and moved up one level.</>}
        onConfirm={async () => { if (deletingFolder && (await lib.deleteFolder(deletingFolder.id))) setDeletingFolder(null); }}
      />
    </div>
  );
}
