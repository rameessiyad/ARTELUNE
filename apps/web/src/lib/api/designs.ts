import type { DesignDocument, DesignSavePayload } from "@/types/api";
import { apiClient } from "./client";

export const designsApi = {
  get: (projectId: string, signal?: AbortSignal) => apiClient.get<DesignDocument>(`/projects/${projectId}/design`, { signal }),
  save: (projectId: string, payload: DesignSavePayload) => apiClient.put<DesignDocument>(`/projects/${projectId}/design`, payload),
};
