"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, CloudOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SaveStatus } from "../engine/save-controller";

const VIEW: Record<SaveStatus, { label: string; tone: string; icon: React.ReactNode }> = {
  idle: { label: "Saved", tone: "text-muted", icon: <Check className="h-3.5 w-3.5 text-accent" /> },
  saved: { label: "Saved", tone: "text-muted", icon: <Check className="h-3.5 w-3.5 text-accent" /> },
  unsaved: { label: "Unsaved changes", tone: "text-muted", icon: <span className="h-2 w-2 rounded-full bg-secondary" /> },
  saving: { label: "Saving…", tone: "text-muted", icon: <Loader2 className="h-3.5 w-3.5 animate-spin" /> },
  error: { label: "Save failed", tone: "text-danger", icon: <CloudOff className="h-3.5 w-3.5" /> },
  conflict: { label: "Out of date", tone: "text-danger", icon: <CircleAlert className="h-3.5 w-3.5" /> },
};

export function SaveIndicator({ status, onRetry, onReload }: { status: SaveStatus; onRetry: () => void; onReload: () => void }) {
  const v = VIEW[status];
  return (
    <div className="flex items-center gap-2" role="status" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={status} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: 0.14 }} className={cn("flex items-center gap-1.5 whitespace-nowrap text-xs font-medium", v.tone)}>
          {v.icon}
          <span className="hidden sm:inline">{v.label}</span>
        </motion.span>
      </AnimatePresence>
      {status === "error" && <button onClick={onRetry} className="text-xs font-medium text-primary hover:underline">Retry</button>}
      {status === "conflict" && <button onClick={onReload} className="text-xs font-medium text-primary hover:underline">Reload latest</button>}
    </div>
  );
}