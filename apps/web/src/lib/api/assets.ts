import type { Asset, AssetFileType, AssetFolder, AssetList, AssetSort } from "@/types/api";
import { apiClient } from "./client";
import { env } from "@/lib/config/env";

/** Storage URLs come from the API (relative for the local provider, absolute for CDNs). */
export const resolveAssetUrl = (url: string) => (/^https?:\/\//.test(url) ? url : `${env.apiBaseUrl}${url}`);

export interface AssetQuery {
  q?: string;
  fileType?: AssetFileType | "all";
  /** A folder id, "root" for only unfiled assets, or undefined for everything. */
  folder?: string | "root";
  favorites?: boolean;
  sort?: AssetSort;
  limit?: number;
  offset?: number;
}

/** Maps UI filters to API query params (kept pure so it can be unit-tested). */
export function assetQueryParams({ q, fileType, folder, favorites, sort, limit = 40, offset = 0 }: AssetQuery) {
  return {
    q: q?.trim() || undefined,
    file_type: fileType && fileType !== "all" ? fileType : undefined,
    folder_id: folder && folder !== "root" ? folder : undefined,
    root_only: folder === "root" ? "true" : undefined,
    favorites: favorites ? "true" : undefined,
    sort,
    limit,
    offset: offset || undefined,
  };
}

const base = (ws: string) => `/workspaces/${ws}`;

export const assetsApi = {
  upload: (workspaceId: string, file: File, folderId?: string | null) => {
    const form = new FormData();
    form.append("file", file);
    if (folderId) form.append("folder_id", folderId);
    return apiClient.post<Asset>(`${base(workspaceId)}/assets`, form);
  },
  list: (workspaceId: string, query: AssetQuery = {}, signal?: AbortSignal) =>
    apiClient.get<AssetList>(`${base(workspaceId)}/assets`, { signal, query: assetQueryParams(query) }),
  update: (workspaceId: string, id: string, data: { name?: string; is_favorite?: boolean; folder_id?: string | null }) =>
    apiClient.patch<Asset>(`${base(workspaceId)}/assets/${id}`, data),
  remove: (workspaceId: string, id: string) => apiClient.delete(`${base(workspaceId)}/assets/${id}`),

  listFolders: (workspaceId: string, signal?: AbortSignal) => apiClient.get<AssetFolder[]>(`${base(workspaceId)}/asset-folders`, { signal }),
  createFolder: (workspaceId: string, name: string, parentId?: string | null) =>
    apiClient.post<AssetFolder>(`${base(workspaceId)}/asset-folders`, { name, parent_folder_id: parentId ?? null }),
  renameFolder: (workspaceId: string, id: string, name: string) => apiClient.patch<AssetFolder>(`${base(workspaceId)}/asset-folders/${id}`, { name }),
  removeFolder: (workspaceId: string, id: string) => apiClient.delete(`${base(workspaceId)}/asset-folders/${id}`),
};
