"use client";

import { Reorder } from "framer-motion";
import { Copy, EyeOff, Plus, Trash2 } from "lucide-react";
import { useCallback } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useDeck, usePresentation } from "./presentation-context";
import type { DeckSlide } from "./engine/deck";
import { useSlideThumbnails } from "./use-slide-thumbnails";

function Thumb({ slide, url, ratio }: { slide: DeckSlide; url?: string; ratio: number }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[5px] bg-white" style={{ aspectRatio: String(ratio), backgroundColor: slide.background_color === "transparent" ? "#fff" : slide.background_color }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL of a freshly rendered slide */}
      {url ? <img src={url} alt="" draggable={false} className="absolute inset-0 h-full w-full select-none object-contain" /> : <div className="skeleton absolute inset-0" />}
    </div>
  );
}

const iconBtn = "flex h-6 w-6 items-center justify-center rounded-md bg-surface/90 text-muted shadow-card backdrop-blur transition-colors hover:text-foreground focus-visible:opacity-100";

/** Slide thumbnails: click to open, drag to reorder (Alt+↑/↓ from the keyboard), hover for duplicate/delete. */
export function SlideSorter({ orientation }: { orientation: "vertical" | "horizontal" }) {
  const { slides, activeId, width, height } = useDeck();
  const { store, controller } = usePresentation();
  const urls = useSlideThumbnails(slides, width, height);
  const vertical = orientation === "vertical";
  const ratio = width / height;

  const onKey = useCallback((e: React.KeyboardEvent, id: string) => {
    const prev = vertical ? "ArrowUp" : "ArrowLeft", next = vertical ? "ArrowDown" : "ArrowRight";
    if (e.key !== prev && e.key !== next) return;
    e.preventDefault();
    const delta = e.key === next ? 1 : -1;
    if (e.altKey) store.move(id, delta);
    else void controller.step(delta);
  }, [vertical, store, controller]);

  return (
    <div className={cn("flex shrink-0 bg-sidebar", vertical ? "w-52 flex-col border-r border-border" : "h-28 border-t border-border")} aria-label="Slides">
      <Reorder.Group
        axis={vertical ? "y" : "x"} values={slides.map((s) => s.id)} onReorder={(ids) => store.reorder(ids)}
        className={cn("flex min-h-0 flex-1 gap-2 p-3", vertical ? "flex-col overflow-y-auto" : "items-stretch overflow-x-auto")}
      >
        {slides.map((s, i) => {
          const active = s.id === activeId;
          return (
            <Reorder.Item key={s.id} value={s.id} className={cn("group relative flex shrink-0 list-none gap-2", vertical ? "items-start" : "w-36 flex-col")} whileDrag={{ scale: 1.03, zIndex: 20 }}>
              <span className={cn("select-none pt-1 text-[11px] font-medium tabular-nums", vertical ? "w-4 text-right" : "text-left", active ? "text-primary" : "text-muted")}>{i + 1}</span>
              <button
                onClick={() => void controller.goTo(s.id)} onKeyDown={(e) => onKey(e, s.id)}
                aria-label={`Slide ${i + 1}${s.is_hidden ? " (hidden)" : ""}`} aria-current={active ? "true" : undefined}
                className={cn("relative min-w-0 flex-1 rounded-md border-2 p-0.5 text-left transition-[border-color,box-shadow,opacity]", active ? "border-primary shadow-glow" : "border-transparent hover:border-primary/40", s.is_hidden && "opacity-55")}
              >
                <Thumb slide={s} url={urls[s.id]} ratio={ratio} />
                {s.is_hidden && <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded bg-dark/70 text-white"><EyeOff className="h-3 w-3" /></span>}
              </button>
              <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <Tooltip label="Duplicate slide"><button className={iconBtn} aria-label={`Duplicate slide ${i + 1}`} onClick={() => void controller.duplicateSlide(s.id)}><Copy className="h-3 w-3" /></button></Tooltip>
                {slides.length > 1 && <Tooltip label="Delete slide"><button className={cn(iconBtn, "hover:text-danger")} aria-label={`Delete slide ${i + 1}`} onClick={() => void controller.deleteSlide(s.id)}><Trash2 className="h-3 w-3" /></button></Tooltip>}
              </div>
            </Reorder.Item>
          );
        })}
      </Reorder.Group>
      <div className={cn("shrink-0", vertical ? "border-t border-border p-3" : "flex items-center border-l border-border p-3")}>
        <button onClick={() => void controller.addSlide("blank")} className={cn("flex items-center justify-center gap-1.5 rounded-md border border-dashed border-border text-xs font-medium text-muted transition-colors hover:border-primary/50 hover:text-primary", vertical ? "h-9 w-full" : "h-full w-14 flex-col")}>
          <Plus className="h-4 w-4" /> {vertical ? "Add slide" : "Add"}
        </button>
      </div>
    </div>
  );
}
