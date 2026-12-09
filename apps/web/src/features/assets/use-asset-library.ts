"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { assetsApi } from "@/lib/api/assets";
import { ApiError } from "@/lib/api/client";
import type { Asset, AssetFolder } from "@/types/api";
import { DEFAULT_FILTERS, matchesFilters, type AssetFilters } from "./filters";
import { validateAssetFile } from "./validation";

const msg = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

/**
 * One source of truth for browsing a workspace's assets (used by the /assets page and the editor panel):
 * filtering, debounced search, incremental loading, folders, and the mutations that keep local state in sync.
 */
export function useAssetLibrary(workspaceId: string | undefined, pageSize = 30) {
  const toast = useToast();
  const [filters, setFilters] = useState<AssetFilters>(DEFAULT_FILTERS);
  const q = useDebouncedValue(filters.q, 250);
  const [items, setItems] = useState<Asset[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [folders, setFolders] = useState<AssetFolder[]>([]);
  const [uploading, setUploading] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const { fileType, folder, favorites, sort } = filters;
  useEffect(() => {
    if (!workspaceId) return;
    const c = new AbortController();
    setStatus("loading");
    assetsApi
      .list(workspaceId, { q, fileType, folder, favorites, sort, limit: pageSize }, c.signal)
      .then((res) => { setItems(res.items); setTotal(res.total); setStatus("ready"); })
      .catch(() => !c.signal.aborted && setStatus("error"));
    return () => c.abort();
  }, [workspaceId, q, fileType, folder, favorites, sort, pageSize, attempt]);

  const refreshFolders = useCallback(() => {
    if (!workspaceId) return;
    assetsApi.listFolders(workspaceId).then(setFolders).catch(() => undefined);
  }, [workspaceId]);
  useEffect(refreshFolders, [refreshFolders]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const patch = useCallback((f: Partial<AssetFilters>) => setFilters((cur) => ({ ...cur, ...f })), []);

  const loadMore = useCallback(async () => {
    if (!workspaceId || loadingMore || items.length >= total) return;
    setLoadingMore(true);
    try {
      const res = await assetsApi.list(workspaceId, { q, fileType, folder, favorites, sort, limit: pageSize, offset: items.length });
      setItems((cur) => [...cur, ...res.items.filter((n) => !cur.some((c) => c.id === n.id))]);
      setTotal(res.total);
    } catch (err) {
      toast.error(msg(err, "Couldn't load more assets"));
    } finally {
      setLoadingMore(false);
    }
  }, [workspaceId, loadingMore, items.length, total, q, fileType, folder, favorites, sort, pageSize, toast]);

  const upload = useCallback(async (file: File, folderId?: string | null): Promise<Asset | null> => {
    if (!workspaceId) return null;
    const invalid = validateAssetFile(file);
    if (invalid) { toast.error(`${file.name}: ${invalid}`); return null; }
    setUploading((n) => n + 1);
    try {
      const target = folderId === undefined ? (filtersRef.current.folder && filtersRef.current.folder !== "root" ? filtersRef.current.folder : null) : folderId;
      const asset = await assetsApi.upload(workspaceId, file, target);
      if (matchesFilters(asset, filtersRef.current)) {
        setItems((cur) => [asset, ...cur.filter((a) => a.id !== asset.id)]);
        setTotal((t) => t + 1);
      }
      refreshFolders();
      return asset;
    } catch (err) {
      toast.error(`${file.name}: ${msg(err, "Upload failed. Please try again.")}`);
      return null;
    } finally {
      setUploading((n) => n - 1);
    }
  }, [workspaceId, toast, refreshFolders]);

  const uploadMany = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files);
    let ok = 0;
    for (const f of list) if (await upload(f)) ok++;
    if (ok > 0) toast.success(ok === 1 ? "Asset uploaded" : `${ok} assets uploaded`);
  }, [upload, toast]);

  const updateAsset = useCallback(async (id: string, data: { name?: string; is_favorite?: boolean; folder_id?: string | null }) => {
    if (!workspaceId) return null;
    try {
      const updated = await assetsApi.update(workspaceId, id, data);
      setItems((cur) => {
        const next = cur.map((a) => (a.id === id ? updated : a));
        return next.filter((a) => matchesFilters(a, filtersRef.current)); // e.g. moved out of the open folder, un-favorited
      });
      if ("folder_id" in data) refreshFolders();
      return updated;
    } catch (err) {
      toast.error(msg(err, "Couldn't update the asset"));
      return null;
    }
  }, [workspaceId, toast, refreshFolders]);

  const removeAsset = useCallback(async (id: string) => {
    if (!workspaceId) return false;
    try {
      await assetsApi.remove(workspaceId, id);
      setItems((cur) => cur.filter((a) => a.id !== id));
      setTotal((t) => Math.max(0, t - 1));
      refreshFolders();
      toast.success("Asset deleted");
      return true;
    } catch (err) {
      toast.error(msg(err, "Couldn't delete the asset"));
      return false;
    }
  }, [workspaceId, toast, refreshFolders]);

  const createFolder = useCallback(async (name: string, parentId?: string | null) => {
    if (!workspaceId) return null;
    try {
      const f = await assetsApi.createFolder(workspaceId, name, parentId);
      setFolders((cur) => [...cur, f]);
      return f;
    } catch (err) {
      toast.error(msg(err, "Couldn't create the folder"));
      return null;
    }
  }, [workspaceId, toast]);

  const renameFolder = useCallback(async (id: string, name: string) => {
    if (!workspaceId) return false;
    try {
      const f = await assetsApi.renameFolder(workspaceId, id, name);
      setFolders((cur) => cur.map((x) => (x.id === id ? { ...x, name: f.name } : x)));
      return true;
    } catch (err) {
      toast.error(msg(err, "Couldn't rename the folder"));
      return false;
    }
  }, [workspaceId, toast]);

  const deleteFolder = useCallback(async (id: string) => {
    if (!workspaceId) return false;
    try {
      await assetsApi.removeFolder(workspaceId, id);
      if (filtersRef.current.folder === id) patch({ folder: undefined });
      refreshFolders();
      reload(); // assets inside moved up a level
      toast.success("Folder deleted. Its assets were kept.");
      return true;
    } catch (err) {
      toast.error(msg(err, "Couldn't delete the folder"));
      return false;
    }
  }, [workspaceId, toast, patch, refreshFolders, reload]);

  return useMemo(
    () => ({
      filters, patch, items, total, status, loadingMore, hasMore: items.length < total, loadMore, reload, folders, uploading,
      upload, uploadMany, updateAsset, removeAsset, createFolder, renameFolder, deleteFolder,
    }),
    [filters, patch, items, total, status, loadingMore, loadMore, reload, folders, uploading, upload, uploadMany, updateAsset, removeAsset, createFolder, renameFolder, deleteFolder],
  );
}
