"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { projectsApi, type ProjectFilters } from "@/lib/api/projects";
import type { ProjectList } from "@/types/api";
import { useProjectActions } from "./projects-context";

export type ProjectsState =
  | { status: "loading"; data: ProjectList | null }
  | { status: "success"; data: ProjectList }
  | { status: "error"; data: ProjectList | null; message: string };

/** Fetches projects for a workspace; refetches on filter changes and after any project mutation. */
export function useProjects(filters: Omit<ProjectFilters, "workspaceId"> & { workspaceId: string | undefined }) {
  const { version } = useProjectActions();
  const { workspaceId, type, q, limit } = filters;
  const [state, setState] = useState<ProjectsState>({ status: "loading", data: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!workspaceId) return;
    const controller = new AbortController();
    // Keep previous data visible while refetching so the grid doesn't flash.
    setState((s) => ({ status: "loading", data: s.data }));
    projectsApi
      .list({ workspaceId, type, q, limit }, controller.signal)
      .then((data) => setState({ status: "success", data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState((s) => ({ status: "error", data: s.data, message: err instanceof ApiError ? err.message : "Failed to load projects" }));
      });
    return () => controller.abort();
  }, [workspaceId, type, q, limit, version, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}