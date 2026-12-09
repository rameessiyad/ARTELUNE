"use client";

import { Maximize, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { Tooltip } from "@/components/ui/tooltip";
import { useEditor, useViewport } from "../editor-context";

const PRESETS = [0.25, 0.5, 1, 2];

export function ZoomControls() {
  const { engine } = useEditor();
  const { zoom } = useViewport();
  return (
    <div className="flex items-center gap-0.5">
      <Tooltip label="Zoom out" shortcut="Ctrl −"><Button variant="ghost" size="sm" icon aria-label="Zoom out" onClick={() => engine.zoomStep(-1)}><Minus className="h-4 w-4" /></Button></Tooltip>
      <Dropdown
        align="left"
        className="w-36"
        renderTrigger={({ toggle }) => (
          <button onClick={toggle} aria-label="Zoom level" className="h-8 min-w-14 rounded-md px-2 text-xs font-medium tabular-nums transition-colors hover:bg-hover">{Math.round(zoom * 100)}%</button>
        )}
      >
        {(close) => (
          <>
            {PRESETS.map((p) => <button key={p} onClick={() => { engine.zoomTo(p); close(); }} className="flex w-full rounded-md px-3 py-1.5 text-left text-sm hover:bg-hover">{p * 100}%</button>)}
            <button onClick={() => { engine.fit(); close(); }} className="flex w-full rounded-md px-3 py-1.5 text-left text-sm hover:bg-hover">Fit to screen</button>
          </>
        )}
      </Dropdown>
      <Tooltip label="Zoom in" shortcut="Ctrl +"><Button variant="ghost" size="sm" icon aria-label="Zoom in" onClick={() => engine.zoomStep(1)}><Plus className="h-4 w-4" /></Button></Tooltip>
      <Tooltip label="Fit to screen" shortcut="Ctrl 0"><Button variant="ghost" size="sm" icon aria-label="Fit to screen" onClick={() => engine.fit()}><Maximize className="h-4 w-4" /></Button></Tooltip>
    </div>
  );
}