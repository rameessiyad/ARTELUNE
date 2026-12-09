"use client";

import { motion } from "framer-motion";
import { buttonMotion } from "@/lib/motion";
import { useEditor } from "../editor-context";
import type { TextPreset } from "../engine/types";

const PRESETS: { id: TextPreset; label: string; sample: string; cls: string }[] = [
  { id: "heading", label: "Add a heading", sample: "Heading", cls: "text-2xl font-bold" },
  { id: "subheading", label: "Add a subheading", sample: "Subheading", cls: "text-lg font-semibold" },
  { id: "body", label: "Add body text", sample: "A little bit of body text", cls: "text-sm" },
];

export function TextPanel() {
  const { engine } = useEditor();
  return (
    <div className="space-y-2.5 p-4">
      <p className="text-xs text-muted">Click to add text to the center of your view. Double-click text on the canvas to edit it.</p>
      {PRESETS.map((p) => (
        <motion.button
          key={p.id}
          {...buttonMotion}
          onMouseDown={(e) => e.preventDefault()} // keep focus where it was (canvas/text editor)
          onClick={() => void engine.addText(p.id)}
          aria-label={p.label}
          className="flex w-full flex-col items-start rounded-lg border border-border bg-background px-4 py-3 text-left transition-colors hover:border-primary/50 hover:bg-hover"
        >
          <span className={p.cls}>{p.sample}</span>
          <span className="mt-0.5 text-[11px] text-muted">{p.label}</span>
        </motion.button>
      ))}
    </div>
  );
}