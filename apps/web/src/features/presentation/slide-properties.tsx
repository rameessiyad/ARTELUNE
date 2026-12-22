"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ColorField, NumberField, PanelSection } from "@/components/ui/editor-fields";
import { Switch } from "@/components/ui/switch";
import { useArtboard, useEditor } from "@/features/editor/editor-context";
import { cn } from "@/lib/utils";
import { useDeck, usePresentation } from "./presentation-context";

export const SLIDE_SIZES = [
  { label: "Widescreen 16:9", w: 1920, h: 1080 },
  { label: "Standard 4:3", w: 1440, h: 1080 },
  { label: "Widescreen 16:10", w: 1920, h: 1200 },
  { label: "Square", w: 1080, h: 1080 },
  { label: "A4 landscape", w: 1754, h: 1240 },
];

/** Shown in the right panel when no object is selected: this slide's settings and the deck's slide size. */
export function SlideProperties() {
  const { engine } = useEditor();
  const { controller } = usePresentation();
  const { slides, activeId, width, height } = useDeck();
  const art = useArtboard();
  const slide = slides.find((s) => s.id === activeId);
  const [w, setW] = useState(width);
  const [h, setH] = useState(height);
  const [scale, setScale] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setW(width); setH(height); }, [width, height]);
  if (!slide) return null;
  const transparent = art.background === "transparent";
  const changed = w !== width || h !== height;

  async function apply() {
    setBusy(true);
    try { await controller.resize(w, h, scale); } finally { setBusy(false); }
  }

  return (
    <>
      <PanelSection title="Slide">
        <Switch label="Hide this slide" description="Hidden slides stay in the deck but are skipped when presenting." checked={slide.is_hidden} onChange={(v) => controller.store.updateMeta(slide.id, { is_hidden: v })} />
      </PanelSection>
      <PanelSection title="Background">
        <ColorField label="Color" value={transparent ? "#FFFFFF" : art.background} transparent={transparent} allowTransparent onTransparent={() => engine.setArtboardBackground("transparent", false)} onChange={(c) => engine.setArtboardBackground(c)} />
      </PanelSection>
      <PanelSection title="Slide size">
        <div className="flex flex-wrap gap-1.5">
          {SLIDE_SIZES.map((p) => (
            <button key={p.label} onClick={() => { setW(p.w); setH(p.h); }} title={`${p.w} × ${p.h}`}
              className={cn("rounded-full border px-2.5 py-1 text-[11px] transition-colors", w === p.w && h === p.h ? "border-primary bg-primary-soft text-primary" : "border-border text-muted hover:text-foreground")}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="W" value={w} min={100} max={8000} unit="px" onCommit={setW} />
          <NumberField label="H" value={h} min={100} max={8000} unit="px" onCommit={setH} />
        </div>
        <Switch label="Scale content" description="Fit existing artwork to the new size." checked={scale} onChange={setScale} />
        <Button size="sm" className="w-full" disabled={!changed} loading={busy} onClick={() => void apply()}>Apply to all slides</Button>
        <p className="text-[11px] leading-relaxed text-muted">Resizing applies to every slide and can&apos;t be undone with Ctrl Z.</p>
      </PanelSection>
    </>
  );
}
