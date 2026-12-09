"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { workspacesApi } from "@/lib/api/workspaces";
import type { Workspace } from "@/types/api";

const STORAGE_KEY = "prismora.workspace"; // only a UI preference; the API re-checks membership on every request

interface WorkspaceContextValue {
  status: "loading" | "ready" | "error";
  error: string | null;
  workspaces: Workspace[];
  current: Workspace | null;
  selectWorkspace: (id: string) => void;
  replaceWorkspace: (w: Workspace) => void;
  reload: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [status, setStatus] = useState<WorkspaceContextValue["status"]>("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    workspacesApi
      .list(controller.signal)
      .then((list) => {
        setWorkspaces(list);
        const saved = localStorage.getItem(STORAGE_KEY);
        setCurrentId(list.find((w) => w.id === saved)?.id ?? list[0]?.id ?? null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load workspaces");
        setStatus("error");
      });
    return () => controller.abort();
  }, [attempt]);

  const selectWorkspace = useCallback((id: string) => {
    setCurrentId(id);
    localStorage.setItem(STORAGE_KEY, id);
  }, []);
  const replaceWorkspace = useCallback((w: Workspace) => setWorkspaces((list) => list.map((x) => (x.id === w.id ? w : x))), []);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const current = workspaces.find((w) => w.id === currentId) ?? null;
  const value = useMemo(
    () => ({ status, error, workspaces, current, selectWorkspace, replaceWorkspace, reload }),
    [status, error, workspaces, current, selectWorkspace, replaceWorkspace, reload],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}