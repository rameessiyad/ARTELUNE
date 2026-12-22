"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { EditorContext, type EditorContextValue } from "@/features/editor/editor-context";
import { PropertiesPanel } from "@/features/editor/panels/properties-panel";
import { ToolPanel } from "@/features/editor/panels/tool-panel";
import { ToolRail, type Tool } from "@/features/editor/tool-rail";
import { useEditorShortcuts } from "@/features/editor/use-editor-shortcuts";
import { useEngineStage } from "@/features/editor/use-engine-stage";
import { useMediaQuery } from "@/hooks/use-media-query";
import { transitions } from "@/lib/motion";
import type { Presentation, Project } from "@/types/api";
import { DeckController } from "./engine/controller";
import { DeckStore } from "./engine/deck";
import { NotesPanel } from "./notes-panel";
import { PresentationContext, type PresentationContextValue } from "./presentation-context";
import { PresentationHeader } from "./presentation-header";
import { SlideProperties } from "./slide-properties";
import { SlideSorter } from "./slide-sorter";
import { SlideToolbar } from "./slide-toolbar";
import { useDeckSession } from "./use-deck-session";

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
};

export function PresentationShell({ project, deck }: { project: Project; deck: Presentation }) {
  const [store] = useState(() => new DeckStore(deck));
  const first = store.active;
  const { stage, engine } = useEngineStage({ canvas_json: first.canvas_json, canvas_width: deck.slide_width, canvas_height: deck.slide_height, background_color: first.background_color });
  const [tool, setTool] = useState<Tool>("select");
  const [propsOpen, setPropsOpen] = useState(false);
  const desktop = useMediaQuery("(min-width: 1024px)", true);

  const controller = useMemo(() => (engine ? new DeckController(store, engine) : null), [engine, store]);
  useEffect(() => {
    controller?.start();
    return () => controller?.dispose();
  }, [controller]);

  const session = useDeckSession(controller, project.id, deck.version);
  const save = useCallback(() => void session.flush(), [session]);
  useEditorShortcuts(engine, save);

  // Slide navigation: PageUp / PageDown (not while typing in a field or editing text on the canvas).
  useEffect(() => {
    if (!controller || !engine) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || engine.isTyping()) return;
      if (e.key === "PageDown") { e.preventDefault(); void controller.step(1); }
      else if (e.key === "PageUp") { e.preventDefault(); void controller.step(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [controller, engine]);

  const editorCtx = useMemo<EditorContextValue | null>(
    () => (engine ? { engine, session, project, workspaceId: deck.workspace_id } : null),
    [engine, session, project, deck.workspace_id],
  );
  const deckCtx = useMemo<PresentationContextValue | null>(() => (controller ? { store, controller } : null), [controller, store]);
  const ready = !!(editorCtx && deckCtx);
  const slideProps = useMemo(() => <SlideProperties />, []);

  const body = (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      {ready ? (
        <>
          <PresentationHeader showPropertiesToggle={!desktop} onToggleProperties={() => setPropsOpen((o) => !o)} />
          <SlideToolbar onTool={setTool} />
        </>
      ) : (
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-3"><Skeleton className="h-8 w-8" /><Skeleton className="h-8 w-44" /></div>
      )}

      <div className="flex min-h-0 flex-1">
        {ready && desktop && <SlideSorter orientation="vertical" />}
        <div className="relative flex shrink-0">
          {ready ? (
            <>
              <ToolRail tool={tool} onChange={setTool} />
              <ToolPanel tool={tool} />
            </>
          ) : (
            <div className="flex w-14 flex-col items-center gap-2 border-r border-border bg-surface py-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-10" />)}</div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1 bg-workspace">
            <div ref={stage} className="absolute inset-0 touch-none" />
            <AnimatePresence>
              {!ready && (
                <motion.div exit={{ opacity: 0 }} transition={transitions.base} className="absolute inset-0 flex items-center justify-center bg-workspace">
                  <Skeleton className="aspect-video w-[70%] max-w-[960px] rounded-md" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {ready && <NotesPanel />}
          {ready && !desktop && <SlideSorter orientation="horizontal" />}
        </div>

        {ready && desktop && <aside className="w-72 shrink-0 border-l border-border bg-surface"><PropertiesPanel whenEmpty={slideProps} /></aside>}
      </div>

      <AnimatePresence>
        {ready && !desktop && propsOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPropsOpen(false)} />
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={transitions.base} className="fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] border-l border-border bg-surface shadow-pop">
              <PropertiesPanel whenEmpty={slideProps} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );

  // The providers stay mounted even while their value is null: swapping the root element when the engine
  // becomes ready would remount the tree and discard the canvas the engine attached to the stage.
  return (
    <EditorContext.Provider value={editorCtx}>
      <PresentationContext.Provider value={deckCtx}>{body}</PresentationContext.Provider>
    </EditorContext.Provider>
  );
}
