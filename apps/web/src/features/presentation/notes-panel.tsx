"use client";

import { ChevronDown, ChevronUp, StickyNote } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useDeck, usePresentation } from "./presentation-context";

const MAX_NOTES = 20000;

/** Speaker notes for the active slide, saved with the deck. */
export function NotesPanel() {
  const { slides, activeId } = useDeck();
  const { store } = usePresentation();
  const [open, setOpen] = useState(true);
  const slide = slides.find((s) => s.id === activeId);
  if (!slide) return null;
  return (
    <section className="shrink-0 border-t border-border bg-surface" aria-label="Speaker notes">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-8 w-full items-center gap-2 px-4 text-xs font-medium text-muted transition-colors hover:text-foreground">
        <StickyNote className="h-3.5 w-3.5" /> Speaker notes {open ? <ChevronDown className="ml-auto h-3.5 w-3.5" /> : <ChevronUp className="ml-auto h-3.5 w-3.5" />}
      </button>
      <div className={cn("overflow-hidden transition-[height] duration-200", open ? "h-24" : "h-0")}>
        <textarea
          key={slide.id} value={slide.notes} maxLength={MAX_NOTES} aria-label="Speaker notes for this slide" tabIndex={open ? 0 : -1}
          onChange={(e) => store.updateMeta(slide.id, { notes: e.target.value })}
          placeholder="Add notes for this slide. They're saved with the deck."
          className="h-full w-full resize-none bg-transparent px-4 pb-3 text-sm placeholder:text-muted/70 focus:outline-none"
        />
      </div>
    </section>
  );
}
