"use client";

import { useEffect } from "react";
import type { EditorEngine } from "./engine/editor-engine";

const isEditable = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
};

/** Global editor shortcuts. They stand down while the user types in a field or edits canvas text. */
export function useEditorShortcuts(engine: EditorEngine | null, save: () => void) {
  useEffect(() => {
    if (!engine) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === "s") {
        e.preventDefault(); // always intercept the browser's "Save page"
        save();
        return;
      }
      if (isEditable(e.target) || engine.isTyping()) return;

      if (mod && key === "z") { e.preventDefault(); e.shiftKey ? engine.redo() : engine.undo(); return; }
      if (mod && key === "y") { e.preventDefault(); engine.redo(); return; }
      if (mod && key === "a") { e.preventDefault(); engine.selectAll(); return; }
      if (mod && key === "d") { e.preventDefault(); void engine.duplicateSelected(); return; }
      if (mod && (e.key === "=" || e.key === "+")) { e.preventDefault(); engine.zoomStep(1); return; }
      if (mod && (e.key === "-" || e.key === "_")) { e.preventDefault(); engine.zoomStep(-1); return; }
      if (mod && e.key === "0") { e.preventDefault(); engine.fit(); return; }
      if (mod && e.key === "1") { e.preventDefault(); engine.zoomTo(1); return; }
      if (mod) return;

      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); engine.deleteSelected(); return; }
      if (e.key === "Escape") { engine.clearSelection(); return; }
      if (e.key.startsWith("Arrow")) {
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        if (engine.getSelection().count) { e.preventDefault(); engine.nudge(dx, dy); }
        return;
      }
      if (e.code === "Space" && (e.target as HTMLElement).tagName !== "BUTTON") { e.preventDefault(); engine.setSpacePan(true); }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") engine.setSpacePan(false);
    };
    const onBlur = () => engine.setSpacePan(false);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [engine, save]);
}

export const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Ctrl/⌘ + Z", action: "Undo" },
  { keys: "Ctrl/⌘ + Shift + Z", action: "Redo" },
  { keys: "Ctrl/⌘ + S", action: "Save now" },
  { keys: "Ctrl/⌘ + A", action: "Select all" },
  { keys: "Ctrl/⌘ + D", action: "Duplicate" },
  { keys: "Delete / Backspace", action: "Delete selection" },
  { keys: "Arrow keys (Shift = 10px)", action: "Nudge selection" },
  { keys: "Ctrl/⌘ + + / −", action: "Zoom in / out" },
  { keys: "Ctrl/⌘ + 0", action: "Fit to screen" },
  { keys: "Ctrl/⌘ + 1", action: "Zoom to 100%" },
  { keys: "Ctrl/⌘ + scroll", action: "Zoom at cursor" },
  { keys: "Scroll / Space + drag", action: "Pan" },
  { keys: "Esc", action: "Deselect" },
];