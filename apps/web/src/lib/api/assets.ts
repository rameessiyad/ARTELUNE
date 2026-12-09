import type { Asset } from "@/types/api";
import { apiClient } from "./client";
import { env } from "@/lib/config/env";

/** Storage URLs come from the API (relative for the local provider, absolute for CDNs). */
export const resolveAssetUrl = (url: string) => (/^https?:\/\//.test(url) ? url : `${env.apiBaseUrl}${url}`);

export const assetsApi = {
  upload: (workspaceId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<Asset>(`/workspaces/${workspaceId}/assets`, form);
  },
  list: (workspaceId: string, signal?: AbortSignal) => apiClient.get<Asset[]>(`/workspaces/${workspaceId}/assets`, { signal }),
};
