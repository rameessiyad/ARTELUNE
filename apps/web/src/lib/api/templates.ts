import type { Template, TemplateCategory, TemplateCategoryInfo, TemplateList, TemplateSort, TemplateUseResult } from "@/types/api";
import { apiClient } from "./client";

export interface TemplateQuery {
  q?: string;
  category?: TemplateCategory | "all";
  sort?: TemplateSort;
  favoritesOnly?: boolean;
  limit?: number;
  offset?: number;
}

/** Maps UI filters to API query params (pure, unit-tested). */
export function templateQueryParams({ q, category, sort, limit = 24, offset = 0 }: TemplateQuery) {
  return { q: q?.trim() || undefined, category: category && category !== "all" ? category : undefined, sort, limit, offset: offset || undefined };
}

export const templatesApi = {
  list: (query: TemplateQuery, signal?: AbortSignal) =>
    apiClient.get<TemplateList>(query.favoritesOnly ? "/templates/favorites" : "/templates", { signal, query: templateQueryParams(query) }),
  categories: (signal?: AbortSignal) => apiClient.get<TemplateCategoryInfo[]>("/templates/categories", { signal }),
  get: (id: string, signal?: AbortSignal) => apiClient.get<Template>(`/templates/${id}`, { signal }),
  favorite: (id: string) => apiClient.post<Template>(`/templates/${id}/favorite`),
  unfavorite: (id: string) => apiClient.delete<Template>(`/templates/${id}/favorite`),
  use: (id: string, workspaceId: string, name?: string) => apiClient.post<TemplateUseResult>(`/templates/${id}/use`, { workspace_id: workspaceId, name }),
};
