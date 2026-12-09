"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MousePointerClick } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { transitions } from "@/lib/motion";
import type { DesignDocument, Project } from "@/types/api";
import { EditorContext, useLayers, type EditorContextValue } from "./editor-context";
import { EditorEngine } from "./engine/editor-engine";
import { EditorHeader } from "./header/editor-header";
import { PropertiesPanel } from "./panels/properties-panel";
import { ToolPanel } from "./panels/tool-panel";
import { ToolRail, type Tool } from "./tool-rail";
import { useEditorSession } from "./use-editor-session";
import { useEditorShortcuts } from "./use-editor-shortcuts";
import { Skeleton } from "@/components/ui/skeleton";

function EmptyCanvasHint() {
  const layers = useLayers();
  return (
    <AnimatePresence>
      {layers.length === 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transitions.base}
          className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-surface/95 px-4 py-2 text-xs text-muted shadow-hover backdrop-blur">
          <MousePointerClick className="h-3.5 w-3.5 text-primary" /> Start with text, a shape or an image from the left toolbar
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EditorShell({ project, doc }: { project: Project; doc: DesignDocument }) {
  const stage = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<EditorEngine | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [propsOpen, setPropsOpen] = useState(false);
  const desktop = useMediaQuery("(min-width: 1024px)", true);

  // Engine lifecycle. The <canvas> is created imperatively because Fabric rewrites its DOM.
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    let cancelled = false;
    const e = new EditorEngine();
    const el = document.createElement("canvas");
    host.appendChild(el);
    const rect = host.getBoundingClientRect();
    e.mount(el, Math.max(rect.width, 100), Math.max(rect.height, 100));

    const ro = new ResizeObserver(() => {
      const r = host.getBoundingClientRect();
      e.resize(r.width, r.height);
    });
    ro.observe(host);

    // Ctrl/pinch = zoom at cursor, plain wheel/trackpad = pan. Must be non-passive to stop page zoom/scroll.
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const r = host.getBoundingClientRect();
      if (ev.ctrlKey || ev.metaKey) {
        const k = Math.abs(ev.deltaY) < 50 ? 0.01 : 0.002;
        e.zoomBy(Math.exp(-ev.deltaY * k), { x: ev.clientX - r.left, y: ev.clientY - r.top });
      } else e.panBy(-ev.deltaX, -ev.deltaY);
    };
    host.addEventListener("wheel", onWheel, { passive: false });

    e.load(doc)
      .then(() => !cancelled && setEngine(e))
      .catch(() => !cancelled && setEngine(e)); // an unreadable document still opens as an empty canvas
    return () => {
      cancelled = true;
      host.removeEventListener("wheel", onWheel);
      ro.disconnect();
      e.dispose();
      host.replaceChildren();
    };
    // The document is only used for the initial load; later changes go through the engine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const session = useEditorSession(engine, project.id, doc.version);
  const save = useCallback(() => void session.flush(), [session]);
  useEditorShortcuts(engine, save);

  const ctx = useMemo<EditorContextValue | null>(
    () => (engine ? { engine, session, project, workspaceId: doc.workspace_id } : null),
    [engine, session, project, doc.workspace_id],
  );

  return (
    <EditorContext.Provider value={ctx}>
      <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        {ctx ? (
          <EditorHeader showPropertiesToggle={!desktop} onToggleProperties={() => setPropsOpen((o) => !o)} />
        ) : (
          <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-3"><Skeleton className="h-8 w-8" /><Skeleton className="h-8 w-44" /></div>
        )}
        <div className="flex min-h-0 flex-1">
          <div className="relative flex shrink-0">
            {ctx ? (
              <>
                <ToolRail tool={tool} onChange={setTool} />
                <ToolPanel tool={tool} />
              </>
            ) : (
              <div className="flex w-14 flex-col items-center gap-2 border-r border-border bg-surface py-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-10" />)}</div>
            )}
          </div>

          <div className="relative min-w-0 flex-1 bg-workspace">
            <div ref={stage} className="absolute inset-0 touch-none" />
            {ctx && <EmptyCanvasHint />}
            <AnimatePresence>
              {!ctx && (
                <motion.div exit={{ opacity: 0 }} transition={transitions.base} className="absolute inset-0 flex items-center justify-center bg-workspace">
                  <Skeleton className="aspect-square h-[60%] max-h-[640px] rounded-md" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {desktop && ctx && <aside className="w-72 shrink-0 border-l border-border bg-surface"><PropertiesPanel /></aside>}
        </div>

        <AnimatePresence>
          {!desktop && ctx && propsOpen && (
            <>
              <motion.div className="fixed inset-0 z-40 bg-dark/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPropsOpen(false)} />
              <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={transitions.base} className="fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] border-l border-border bg-surface shadow-pop">
                <PropertiesPanel />
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>
    </EditorContext.Provider>
  );
}