"use client";

import { useEffect, useRef, useState } from "react";
import type { DesignDocument } from "@/types/api";
import { EditorEngine } from "./engine/editor-engine";

type InitialDoc = Pick<DesignDocument, "canvas_json" | "canvas_width" | "canvas_height" | "background_color">;

/**
 * Mounts a Fabric engine into a host element: sizes it with a ResizeObserver, wires wheel zoom/pan,
 * loads the initial document and tears everything down on unmount. Shared by the design and presentation editors.
 * `engine` is null until the initial document has loaded.
 */
export function useEngineStage(initial: InitialDoc, initialHistory?: () => import("./engine/history").History | undefined) {
  const stage = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<EditorEngine | null>(null);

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

    e.load(initial, initialHistory?.())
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

  return { stage, engine };
}
