import type { Workspace, WorkspaceMember } from "@/types/api";
import { apiClient } from "./client";

export const workspacesApi = {
  list: (signal?: AbortSignal) => apiClient.get<Workspace[]>("/workspaces", { signal }),
  update: (id: string, data: { name?: string; description?: string | null }) => apiClient.patch<Workspace>(`/workspaces/${id}`, data),
  members: (id: string, signal?: AbortSignal) => apiClient.get<WorkspaceMember[]>(`/workspaces/${id}/members`, { signal }),
};