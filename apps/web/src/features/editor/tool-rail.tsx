"use client";

import { motion } from "framer-motion";
import { Hexagon, ImagePlus, Layers, MousePointer2, Type, type LucideIcon } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { buttonMotion, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Tool = "select" | "text" | "shapes" | "images" | "layers";

const TOOLS: { id: Tool; label: string; icon: LucideIcon }[] = [
  { id: "select", label: "Select", icon: MousePointer2 },
  { id: "text", label: "Text", icon: Type },
  { id: "shapes", label: "Shapes", icon: Hexagon },
  { id: "images", label: "Images", icon: ImagePlus },
  { id: "layers", label: "Layers", icon: Layers },
];

export function ToolRail({ tool, onChange }: { tool: Tool; onChange: (t: Tool) => void }) {
  return (
    <nav aria-label="Tools" className="z-20 flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-surface py-3">
      {TOOLS.map(({ id, label, icon: Icon }) => {
        const active = tool === id;
        return (
          <Tooltip key={id} label={label} side="right">
            <motion.button
              {...buttonMotion}
              onClick={() => onChange(active && id !== "select" ? "select" : id)}
              aria-label={label}
              aria-pressed={active}
              className={cn("relative flex h-10 w-10 items-center justify-center rounded-md transition-colors", active ? "text-primary" : "text-muted hover:bg-hover hover:text-foreground")}
            >
              {active && <motion.span layoutId="tool-active" transition={transitions.base} className="absolute inset-0 rounded-md bg-primary-soft dark:shadow-select" />}
              <Icon className="relative h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
            </motion.button>
          </Tooltip>
        );
      })}
    </nav>
  );
}