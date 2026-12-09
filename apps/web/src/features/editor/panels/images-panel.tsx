"use client";

import { Loader2, TriangleAlert, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { assetsApi, resolveAssetUrl } from "@/lib/api/assets";
import { cn } from "@/lib/utils";
import type { Asset } from "@/types/api";
import { useEditor } from "../editor-context";
import { MAX_UPLOAD_MB, useImageUpload } from "../use-image-upload";

export function ImagesPanel() {
  const { engine, workspaceId } = useEditor();
  const { upload, busy, error, clearError } = useImageUpload(workspaceId);
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [listError, setListError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const c = new AbortController();
    assetsApi.list(workspaceId, c.signal).then(setAssets).catch(() => !c.signal.aborted && setListError(true));
    return () => c.abort();
  }, [workspaceId]);

  const place = useCallback((a: Asset) => engine.addImage(resolveAssetUrl(a.url), a.url, a.filename), [engine]);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      const asset = await upload(file);
      if (!asset) return;
      setAssets((list) => [asset, ...(list ?? [])]);
      await place(asset);
    },
    [upload, place],
  );

  return (
    <div className="space-y-4 p-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void handleFiles(e.dataTransfer.files); }}
        className={cn("rounded-lg border border-dashed p-4 text-center transition-colors", dragging ? "border-primary bg-primary-soft" : "border-border bg-background")}
      >
        <input ref={input} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} />
        <Button onClick={() => { clearError(); input.current?.click(); }} loading={busy} className="w-full">
          {!busy && <Upload className="h-4 w-4" />} {busy ? "Uploading…" : "Upload image"}
        </Button>
        <p className="mt-2 text-[11px] text-muted">or drop a file here · PNG, JPEG, GIF, WebP · up to {MAX_UPLOAD_MB} MB</p>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}

      <div>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Your uploads</h3>
        {listError ? (
          <p className="text-xs text-muted">Couldn&apos;t load your uploads.</p>
        ) : assets === null ? (
          <div className="grid grid-cols-2 gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-square rounded-md" />)}</div>
        ) : assets.length === 0 ? (
          <p className="rounded-md bg-background px-3 py-6 text-center text-xs text-muted">No uploads yet. Images you upload appear here for reuse.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {assets.map((a) => (
              <button key={a.id} onClick={() => void place(a)} title={a.filename} className="group relative aspect-square overflow-hidden rounded-md border border-border bg-background transition-colors hover:border-primary">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolveAssetUrl(a.url)} alt={a.filename} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              </button>
            ))}
          </div>
        )}
      </div>
      {busy && <Loader2 className="sr-only animate-spin" aria-label="Uploading" />}
    </div>
  );
}