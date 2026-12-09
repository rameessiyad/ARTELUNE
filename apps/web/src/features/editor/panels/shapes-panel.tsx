"use client";

import { motion } from "framer-motion";
import { Circle, Hexagon, Minus, Square, Triangle, type LucideIcon } from "lucide-react";
import { buttonMotion } from "@/lib/motion";
import { useEditor } from "../editor-context";
import type { ShapeKind } from "../engine/types";

const SHAPES: { kind: ShapeKind; label: string; icon: LucideIcon }[] = [
  { kind: "rect", label: "Rectangle", icon: Square },
  { kind: "circle", label: "Circle", icon: Circle },
  { kind: "triangle", label: "Triangle", icon: Triangle },
  { kind: "line", label: "Line", icon: Minus },
  { kind: "polygon", label: "Hexagon", icon: Hexagon },
];

export function ShapesPanel() {
  const { engine } = useEditor();
  return (
    <div className="p-4">
      <p className="mb-3 text-xs text-muted">Click a shape to add it. Change fill, stroke and corner radius in the right panel.</p>
      <div className="grid grid-cols-3 gap-2.5">
        {SHAPES.map(({ kind, label, icon: Icon }) => (
          <motion.button
            key={kind}
            {...buttonMotion}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => engine.addShape(kind)}
            aria-label={`Add ${label}`}
            className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-muted transition-colors hover:border-primary/50 hover:bg-hover hover:text-primary"
          >
            <Icon className="h-6 w-6" strokeWidth={1.6} />
            <span className="text-[11px]">{label}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}