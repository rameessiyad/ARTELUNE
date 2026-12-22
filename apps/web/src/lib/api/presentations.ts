import type { Presentation, PresentationSavePayload } from "@/types/api";
import { apiClient } from "./client";

export const presentationsApi = {
  get: (projectId: string, signal?: AbortSignal) => apiClient.get<Presentation>(`/projects/${projectId}/presentation`, { signal }),
  save: (projectId: string, payload: PresentationSavePayload) => apiClient.put<{ version: number; updated_at: string }>(`/projects/${projectId}/presentation`, payload),
};
