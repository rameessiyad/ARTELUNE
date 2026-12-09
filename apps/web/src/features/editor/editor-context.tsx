"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { Project } from "@/types/api";
import type { EditorEngine } from "./engine/editor-engine";
import type { SaveStatus } from "./engine/save-controller";
import type { Topic } from "./engine/types";

export interface EditorSession {
  status: SaveStatus;
  flush: () => Promise<boolean>;
  retry: () => Promise<boolean>;
  /** Discards local edits and loads the newest server version (after a conflict). */
  reloadLatest: () => Promise<void>;
}

export interface EditorContextValue {
  engine: EditorEngine;
  session: EditorSession;
  project: Project;
  workspaceId: string;
}

export const EditorContext = createContext<EditorContextValue | null>(null);

export function useEditor() {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within the editor");
  return ctx;
}

/** Subscribes a component to one slice of engine state. Re-renders only when that slice changes. */
function useSlice<T>(topic: Topic, read: (e: EditorEngine) => T): T {
  const { engine } = useEditor();
  return useSyncExternalStore(engine.subscribe(topic), () => read(engine), () => read(engine));
}

export const useSelection = () => useSlice("selection", (e) => e.getSelection());
export const useLayers = () => useSlice("layers", (e) => e.getLayers());
export const useViewport = () => useSlice("viewport", (e) => e.getViewport());
export const useHistoryState = () => useSlice("history", (e) => e.getHistory());
export const useArtboard = () => useSlice("artboard", (e) => e.getArtboard());