"use client";

import { Reorder, useDragControls } from "framer-motion";
import { Eye, EyeOff, GripVertical, Hexagon, ImageIcon, Layers, Lock, Minus, Square, Circle, Triangle, Trash2, Type, Unlock, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useEditor, useLayers, useSelection } from "../editor-context";
import type { LayerItem } from "../engine/layers";

const ICONS: Record<string, LucideIcon> = { textbox: Type, itext: Type, rect: Square, circle: Circle, ellipse: Circle, triangle: Triangle, line: Minus, polygon: Hexagon, image: ImageIcon };

function LayerRow({ layer, selected }: { layer: LayerItem; selected: boolean }) {
  const { engine } = useEditor();
  const controls = useDragControls();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(layer.name);
  const input = useRef<HTMLInputElement>(null);
  const Icon = ICONS[layer.type.toLowerCase()] ?? Layers;

  useEffect(() => { if (editing) input.current?.select(); }, [editing]);
  const finishRename = (save: boolean) => {
    setEditing(false);
    if (save) engine.renameLayer(layer.id, draft);
    else setDraft(layer.name);
  };
  const iconBtn = "flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted transition-colors hover:bg-hover hover:text-foreground";

  return (
    <Reorder.Item
      value={layer.id}
      dragListener={false}
      dragControls={controls}
      onDragEnd={() => engine.commitNow()}
      whileDrag={{ scale: 1.02, zIndex: 5 }}
      transition={{ duration: 0.18 }}
      className={cn(
        "flex items-center gap-1 rounded-md border px-1 py-1 text-sm transition-colors",
        selected ? "border-primary/60 bg-primary-soft dark:shadow-select" : "border-transparent hover:bg-hover",
        !layer.visible && "opacity-50",
      )}
    >
      <button aria-label="Drag to reorder" onPointerDown={(e) => controls.start(e)} className="flex h-7 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-muted active:cursor-grabbing">
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <button onClick={(e) => engine.selectLayer(layer.id, e.shiftKey || e.metaKey || e.ctrlKey)} onDoubleClick={() => { setDraft(layer.name); setEditing(true); }} className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-left" title="Click to select · double-click to rename">
        <Icon className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.8} />
        {editing ? (
          <input
            ref={input}
            value={draft}
            maxLength={60}
            onChange={(e) => setDraft(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onBlur={() => finishRename(true)}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") finishRename(true); if (e.key === "Escape") finishRename(false); }}
            className="h-6 w-full rounded border border-primary bg-background px-1.5 text-xs focus:outline-none"
          />
        ) : (
          <span className="truncate text-[13px]">{layer.name}</span>
        )}
      </button>
      <button aria-label={layer.visible ? "Hide layer" : "Show layer"} onClick={() => engine.setVisible(layer.id, !layer.visible)} className={iconBtn}>
        {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      </button>
      <button aria-label={layer.locked ? "Unlock layer" : "Lock layer"} onClick={() => engine.setLocked(layer.id, !layer.locked)} className={cn(iconBtn, layer.locked && "text-primary")}>
        {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
      </button>
      <button aria-label="Delete layer" onClick={() => engine.deleteLayer(layer.id)} className={cn(iconBtn, "hover:text-danger")}>
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </Reorder.Item>
  );
}

export function LayersPanel() {
  const { engine } = useEditor();
  const layers = useLayers();
  const selection = useSelection();
  const byId = useMemo(() => new Map(layers.map((l) => [l.id, l])), [layers]);
  const ids = useMemo(() => layers.map((l) => l.id), [layers]);

  if (!layers.length) {
    return (
      <div className="flex flex-col items-center px-6 py-12 text-center">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary"><Layers className="h-5 w-5" /></span>
        <p className="text-sm font-medium">No layers yet</p>
        <p className="mt-1 text-xs text-muted">Add text, shapes or images and they&apos;ll be listed here, top-most first.</p>
      </div>
    );
  }
  return (
    <Reorder.Group axis="y" values={ids} onReorder={(next) => engine.setLayerOrder(next)} className="space-y-0.5 p-2">
      {ids.map((id) => {
        const layer = byId.get(id);
        return layer ? <LayerRow key={id} layer={layer} selected={selection.ids.includes(id)} /> : null;
      })}
    </Reorder.Group>
  );
}