"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EditorSession } from "@/features/editor/editor-context";
import { SaveController, type SaveStatus } from "@/features/editor/engine/save-controller";
import { presentationsApi } from "@/lib/api/presentations";
import type { DeckController } from "./engine/controller";
import type { SaveSnapshot } from "./engine/deck";

/** Wires deck changes (canvas edits and structural edits) to the autosave controller. Same guarantees as the design editor. */
export function useDeckSession(controller: DeckController | null, projectId: string, initialVersion: number): EditorSession {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const ref = useRef<SaveController<SaveSnapshot> | null>(null);

  useEffect(() => {
    if (!controller) return;
    const save = new SaveController<SaveSnapshot>(
      {
        snapshot: () => {
          controller.captureNow(); // synchronous, so the payload matches the revision being saved
          return controller.store.buildSave();
        },
        save: async (snap, baseVersion) => {
          const res = await presentationsApi.save(projectId, { ...snap.body, base_version: baseVersion });
          controller.store.markSaved(snap.revs);
          return { version: res.version };
        },
      },
      initialVersion,
    );
    ref.current = save;
    const offStatus = save.subscribe(() => setStatus(save.status));
    const offDirty = controller.onDirty(() => save.markDirty());
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (save.hasUnsavedWork) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      offStatus();
      offDirty();
      save.dispose();
      ref.current = null;
    };
  }, [controller, projectId, initialVersion]);

  const flush = useCallback(() => ref.current?.flush() ?? Promise.resolve(true), []);
  const retry = useCallback(() => ref.current?.retry() ?? Promise.resolve(true), []);
  const reloadLatest = useCallback(async () => {
    if (!controller) return;
    const latest = await presentationsApi.get(projectId);
    await controller.replaceAll(latest);
    ref.current?.rebase(latest.version);
  }, [controller, projectId]);

  return useMemo(() => ({ status, flush, retry, reloadLatest }), [status, flush, retry, reloadLatest]);
}
