import type { Project, ProjectList, ProjectType } from "@/types/api";
import { apiClient } from "./client";

export interface ProjectFilters {
  workspaceId: string;
  type?: ProjectType | "all";
  q?: string;
  limit?: number;
}

export interface ProjectInput {
  name: string;
  description: string | null;
  project_type: ProjectType;
}

export const projectsApi = {
  list: ({ workspaceId, type, q, limit = 50 }: ProjectFilters, signal?: AbortSignal) =>
    apiClient.get<ProjectList>("/projects", {
      signal,
      query: { workspace_id: workspaceId, project_type: type && type !== "all" ? type : undefined, q, limit },
    }),
  get: (id: string, signal?: AbortSignal) => apiClient.get<Project>(`/projects/${id}`, { signal }),
  create: (workspaceId: string, data: ProjectInput) => apiClient.post<Project>("/projects", { ...data, workspace_id: workspaceId }),
  update: (id: string, data: Partial<ProjectInput>) => apiClient.patch<Project>(`/projects/${id}`, data),
  remove: (id: string) => apiClient.delete(`/projects/${id}`),
};