"use client";

import { ChevronDown, ChevronLeft, ChevronRight, Circle, Copy, Eye, EyeOff, Hexagon, ImagePlus, Minus, Plus, Square, Trash2, Triangle, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { Tooltip } from "@/components/ui/tooltip";
import { useEditor } from "@/features/editor/editor-context";
import type { Tool } from "@/features/editor/tool-rail";
import { useDeck, usePresentation } from "./presentation-context";
import { LAYOUTS, type LayoutId, type SlideLayout } from "./engine/layouts";

function LayoutGlyph({ layout }: { layout: SlideLayout }) {
  return (
    <svg viewBox="0 0 16 9" className="h-9 w-16 shrink-0 rounded-[3px] border border-border bg-white" aria-hidden>
      {layout.glyph.map(([x, y, w, h, kind], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx={0.3} fill={kind === "bar" ? "#7565F5" : kind === "title" ? "#11152B" : "#b6bccb"} />
      ))}
    </svg>
  );
}

const sep = <div className="mx-1 hidden h-5 w-px shrink-0 bg-border sm:block" />;

/** Slide and insert actions. Insert buttons call the same engine methods as the design editor's panels. */
export function SlideToolbar({ onTool }: { onTool: (t: Tool) => void }) {
  const { engine } = useEditor();
  const { controller } = usePresentation();
  const { slides, activeId } = useDeck();
  const index = slides.findIndex((s) => s.id === activeId);
  const slide = slides[index]!;

  return (
    <div className="z-20 flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-b border-border bg-surface px-2 sm:px-3" role="toolbar" aria-label="Slide tools">
      <div className="flex shrink-0 items-center">
        <Button size="sm" className="rounded-r-none" onClick={() => void controller.addSlide("blank")}><Plus className="h-4 w-4" /> New slide</Button>
        <Dropdown
          align="left" className="w-72"
          renderTrigger={({ toggle, open }) => <Button size="sm" icon aria-label="Choose a layout for the new slide" aria-expanded={open} onClick={toggle} className="w-7 rounded-l-none border-l border-white/25"><ChevronDown className="h-4 w-4" /></Button>}
        >
          {(close) => (
            <div>
              <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">New slide layout</p>
              {LAYOUTS.map((l) => (
                <button key={l.id} onClick={() => { close(); void controller.addSlide(l.id as LayoutId); }} className="flex w-full items-center gap-3 rounded-md px-3 py-1.5 text-left text-sm hover:bg-hover">
                  <LayoutGlyph layout={l} /> {l.label}
                </button>
              ))}
            </div>
          )}
        </Dropdown>
      </div>
      <Tooltip label="Duplicate slide"><Button variant="ghost" size="sm" icon aria-label="Duplicate slide" onClick={() => void controller.duplicateSlide(activeId)}><Copy className="h-4 w-4" /></Button></Tooltip>
      <Tooltip label={slide.is_hidden ? "Show slide" : "Hide slide"}>
        <Button variant="ghost" size="sm" icon aria-label={slide.is_hidden ? "Show slide" : "Hide slide"} aria-pressed={slide.is_hidden} onClick={() => controller.store.updateMeta(activeId, { is_hidden: !slide.is_hidden })}>
          {slide.is_hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
      </Tooltip>
      <Tooltip label="Delete slide"><Button variant="ghost" size="sm" icon aria-label="Delete slide" disabled={slides.length <= 1} onClick={() => void controller.deleteSlide(activeId)} className="hover:text-danger"><Trash2 className="h-4 w-4" /></Button></Tooltip>
      {sep}
      <Tooltip label="Add a text box"><Button variant="ghost" size="sm" aria-label="Add text" onClick={() => void engine.addText("body")}><Type className="h-4 w-4" /> <span className="hidden md:inline">Text</span></Button></Tooltip>
      <Dropdown
        align="left" className="w-44"
        renderTrigger={({ toggle, open }) => <Button variant="ghost" size="sm" aria-label="Add a shape" aria-expanded={open} onClick={toggle}><Square className="h-4 w-4" /> <span className="hidden md:inline">Shape</span><ChevronDown className="h-3 w-3" /></Button>}
      >
        {(close) => (
          <>
            {([["rect", "Rectangle", Square], ["circle", "Circle", Circle], ["triangle", "Triangle", Triangle], ["polygon", "Hexagon", Hexagon], ["line", "Line", Minus]] as const).map(([kind, label, Icon]) => (
              <button key={kind} onClick={() => { close(); engine.addShape(kind); }} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-hover"><Icon className="h-4 w-4 text-muted" /> {label}</button>
            ))}
          </>
        )}
      </Dropdown>
      <Tooltip label="Insert an image from your assets"><Button variant="ghost" size="sm" aria-label="Add image" onClick={() => onTool("assets")}><ImagePlus className="h-4 w-4" /> <span className="hidden md:inline">Image</span></Button></Tooltip>

      <div className="ml-auto flex shrink-0 items-center gap-1 pl-2">
        <Tooltip label="Previous slide" shortcut="PgUp"><Button variant="ghost" size="sm" icon aria-label="Previous slide" disabled={index <= 0} onClick={() => void controller.step(-1)}><ChevronLeft className="h-4 w-4" /></Button></Tooltip>
        <span className="min-w-14 select-none text-center text-xs font-medium tabular-nums text-muted" aria-live="polite">{index + 1} / {slides.length}</span>
        <Tooltip label="Next slide" shortcut="PgDn"><Button variant="ghost" size="sm" icon aria-label="Next slide" disabled={index >= slides.length - 1} onClick={() => void controller.step(1)}><ChevronRight className="h-4 w-4" /></Button></Tooltip>
      </div>
    </div>
  );
}
