"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  label: string;
  shortcut?: string;
  side?: "right" | "bottom" | "top";
  children: React.ReactNode;
  className?: string;
}

/** Small hover/focus tooltip with a short open delay so it doesn't flicker while moving across toolbars. */
export function Tooltip({ label, shortcut, side = "bottom", children, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), 350);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };
  const pos = side === "right" ? "left-full top-1/2 ml-2 -translate-y-1/2" : side === "top" ? "bottom-full left-1/2 mb-2 -translate-x-1/2" : "left-1/2 top-full mt-2 -translate-x-1/2";
  return (
    <span className={cn("relative inline-flex", className)} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onMouseDown={hide}>
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={cn("pointer-events-none absolute z-[70] flex items-center gap-2 whitespace-nowrap rounded-md border border-border bg-elevated px-2 py-1 text-xs font-medium text-foreground shadow-pop", pos)}
          >
            {label}
            {shortcut && <kbd className="rounded bg-hover px-1 font-sans text-[10px] text-muted">{shortcut}</kbd>}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}