"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { workspacesApi } from "@/lib/api/workspaces";
import type { WorkspaceMember } from "@/types/api";

export function useMembers(workspaceId: string | undefined) {
  const [members, setMembers] = useState<WorkspaceMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!workspaceId) return;
    const controller = new AbortController();
    setMembers(null);
    setError(null);
    workspacesApi.members(workspaceId, controller.signal).then(setMembers).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(err instanceof ApiError ? err.message : "Failed to load members");
    });
    return () => controller.abort();
  }, [workspaceId]);
  return { members, error };
}