"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { designsApi } from "@/lib/api/designs";
import type { EditorSession } from "./editor-context";
import type { EditorEngine } from "./engine/editor-engine";
import { SaveController, type SaveStatus } from "./engine/save-controller";

/**
 * Wires the engine's document changes to the autosave controller.
 * "saved" is only ever shown after the server confirmed the write (see SaveController).
 */
export function useEditorSession(engine: EditorEngine | null, projectId: string, initialVersion: number): EditorSession {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const controllerRef = useRef<SaveController<ReturnType<EditorEngine["getStoredDocument"]>> | null>(null);

  useEffect(() => {
    if (!engine) return;
    const controller = new SaveController(
      {
        snapshot: () => engine.getStoredDocument(),
        save: async (payload, baseVersion) => {
          const doc = await designsApi.save(projectId, { ...payload, base_version: baseVersion });
          return { version: doc.version };
        },
      },
      initialVersion,
    );
    controllerRef.current = controller;
    const offStatus = controller.subscribe(() => setStatus(controller.status));
    const offDoc = engine.subscribe("document")(() => controller.markDirty());

    // Warn before closing the tab while edits aren't safely stored.
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (controller.hasUnsavedWork) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      offStatus();
      offDoc();
      controller.dispose();
      controllerRef.current = null;
    };
  }, [engine, projectId, initialVersion]);

  const flush = useCallback(() => controllerRef.current?.flush() ?? Promise.resolve(true), []);
  const retry = useCallback(() => controllerRef.current?.retry() ?? Promise.resolve(true), []);
  const reloadLatest = useCallback(async () => {
    const latest = await designsApi.get(projectId);
    await engine?.load(latest);
    controllerRef.current?.rebase(latest.version);
  }, [engine, projectId]);

  return useMemo(() => ({ status, flush, retry, reloadLatest }), [status, flush, retry, reloadLatest]);
}