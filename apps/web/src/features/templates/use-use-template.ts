"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { ApiError } from "@/lib/api/client";
import { templatesApi } from "@/lib/api/templates";
import type { Template } from "@/types/api";

/** "Use template": the API creates a brand-new project + design copy, then we open it in the editor. */
export function useUseTemplate() {
  const router = useRouter();
  const toast = useToast();
  const { current } = useWorkspace();
  const [busyId, setBusyId] = useState<string | null>(null);

  const useTemplate = useCallback(async (t: Template) => {
    if (!current) { toast.error("Select a workspace first."); return; }
    if (busyId) return; // ignore double clicks
    setBusyId(t.id);
    try {
      const { project } = await templatesApi.use(t.id, current.id);
      toast.success(`Created “${project.name}”`);
      router.push(`/editor/${project.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't create a design from this template");
      setBusyId(null);
    }
  }, [current, busyId, router, toast]);

  return { useTemplate, busyId };
}
