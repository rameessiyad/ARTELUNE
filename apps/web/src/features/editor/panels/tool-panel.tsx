"use client";

import { AnimatePresence, motion } from "framer-motion";
import { transitions } from "@/lib/motion";
import type { Tool } from "../tool-rail";
import { AssetsPanel } from "./assets-panel";
import { LayersPanel } from "./layers-panel";
import { ShapesPanel } from "./shapes-panel";
import { TextPanel } from "./text-panel";

const TITLES: Record<Exclude<Tool, "select">, string> = { text: "Text", shapes: "Shapes", assets: "Assets", layers: "Layers" };

/** Slide-out panel next to the tool rail. Overlays the canvas on small screens, pushes it on desktop. */
export function ToolPanel({ tool }: { tool: Tool }) {
  return (
    <AnimatePresence initial={false}>
      {tool !== "select" && (
        <motion.aside
          key="panel"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 272, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={transitions.base}
          className="absolute inset-y-0 left-full z-20 overflow-hidden border-r border-border bg-surface shadow-pop md:relative md:left-auto md:shadow-none"
          aria-label={`${TITLES[tool]} panel`}
        >
          <div className="flex h-full w-[272px] flex-col">
            <h2 className="shrink-0 border-b border-border px-4 py-3 text-sm font-semibold">{TITLES[tool]}</h2>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {tool === "text" && <TextPanel />}
              {tool === "shapes" && <ShapesPanel />}
              {tool === "assets" && <AssetsPanel />}
              {tool === "layers" && <LayersPanel />}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}