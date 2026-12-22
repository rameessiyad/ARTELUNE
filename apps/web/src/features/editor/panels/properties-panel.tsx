"use client";

import { AlignCenter, AlignJustify, AlignLeft, AlignRight, ArrowDownToLine, ArrowUpToLine, Bold, ChevronDown, ChevronUp, Copy, ImageUp, Italic, Lock, Trash2, Underline } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ColorField, NumberField, PanelSection, SliderField } from "@/components/ui/editor-fields";
import { resolveAssetUrl } from "@/lib/api/assets";
import { cn } from "@/lib/utils";
import { useArtboard, useEditor, useSelection } from "../editor-context";
import { FONTS } from "../engine/fonts";
import type { ImageMask, SelectionSnapshot } from "../engine/types";
import { ACCEPT } from "@/features/assets/validation";
import { useImageUpload } from "../use-image-upload";

const SIZE_PRESETS = [
  { label: "Square", w: 1080, h: 1080 },
  { label: "Story", w: 1080, h: 1920 },
  { label: "Landscape", w: 1920, h: 1080 },
  { label: "Poster", w: 1800, h: 2400 },
];

const toggle = "flex h-8 flex-1 items-center justify-center rounded-md border text-muted transition-colors hover:text-foreground";
const toggleOn = "border-primary bg-primary-soft text-primary";

function CanvasProperties() {
  const { engine } = useEditor();
  const art = useArtboard();
  const transparent = art.background === "transparent";
  return (
    <>
      <PanelSection title="Canvas">
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="W" value={art.width} min={1} max={8000} unit="px" onCommit={(w) => engine.setArtboardSize(w, art.height)} />
          <NumberField label="H" value={art.height} min={1} max={8000} unit="px" onCommit={(h) => engine.setArtboardSize(art.width, h)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SIZE_PRESETS.map((p) => (
            <button key={p.label} onClick={() => engine.setArtboardSize(p.w, p.h)} title={`${p.w} × ${p.h}`}
              className={cn("rounded-full border px-2.5 py-1 text-[11px] transition-colors", art.width === p.w && art.height === p.h ? toggleOn : "border-border text-muted hover:text-foreground")}>
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-muted">The artboard keeps its size when you zoom or resize the window.</p>
      </PanelSection>
      <PanelSection title="Background">
        <ColorField label="Color" value={transparent ? "#FFFFFF" : art.background} transparent={transparent} allowTransparent onTransparent={() => engine.setArtboardBackground("transparent", false)} onChange={(c) => engine.setArtboardBackground(c)} />
      </PanelSection>
    </>
  );
}

function TextSection({ s }: { s: SelectionSnapshot }) {
  const { engine } = useEditor();
  const t = s.text!;
  const aligns = [["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight], ["justify", AlignJustify]] as const;
  return (
    <PanelSection title="Text">
      <select aria-label="Font family" value={t.fontFamily} onChange={(e) => void engine.setTextProps({ fontFamily: e.target.value })}
        className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25" style={{ fontFamily: t.fontFamily }}>
        {!FONTS.some((f) => f.family === t.fontFamily) && <option value={t.fontFamily}>{t.fontFamily}</option>}
        {FONTS.map((f) => <option key={f.family} value={f.family} style={{ fontFamily: f.family }}>{f.family}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="Aa" value={t.fontSize} min={1} max={1000} unit="px" onCommit={(v) => void engine.setTextProps({ fontSize: v })} />
        <NumberField label="↕" value={t.lineHeight} min={0.5} max={4} step={0.05} decimals={2} onCommit={(v) => void engine.setTextProps({ lineHeight: v })} />
      </div>
      <NumberField label="↔" value={t.charSpacing} min={-200} max={1000} step={10} onCommit={(v) => void engine.setTextProps({ charSpacing: v })} />
      <div className="flex gap-1.5">
        <button aria-label="Bold" aria-pressed={t.bold} onClick={() => void engine.setTextProps({ bold: !t.bold })} className={cn(toggle, t.bold ? toggleOn : "border-border")}><Bold className="h-4 w-4" /></button>
        <button aria-label="Italic" aria-pressed={t.italic} onClick={() => void engine.setTextProps({ italic: !t.italic })} className={cn(toggle, t.italic ? toggleOn : "border-border")}><Italic className="h-4 w-4" /></button>
        <button aria-label="Underline" aria-pressed={t.underline} onClick={() => void engine.setTextProps({ underline: !t.underline })} className={cn(toggle, t.underline ? toggleOn : "border-border")}><Underline className="h-4 w-4" /></button>
      </div>
      <div className="flex gap-1.5">
        {aligns.map(([a, Icon]) => (
          <button key={a} aria-label={`Align ${a}`} aria-pressed={t.align === a} onClick={() => void engine.setTextProps({ align: a })} className={cn(toggle, t.align === a ? toggleOn : "border-border")}><Icon className="h-4 w-4" /></button>
        ))}
      </div>
    </PanelSection>
  );
}

function ImageSection({ s }: { s: SelectionSnapshot }) {
  const { engine, workspaceId } = useEditor();
  const { upload, busy, error } = useImageUpload(workspaceId);
  const input = useRef<HTMLInputElement>(null);
  const masks: [ImageMask, string][] = [["none", "None"], ["rounded", "Rounded"], ["circle", "Circle"]];
  const replace = async (file?: File) => {
    if (!file) return;
    const asset = await upload(file);
    if (asset) await engine.replaceImage(resolveAssetUrl(asset.asset_url), asset.asset_url);
  };
  return (
    <PanelSection title="Image">
      <div>
        <p className="mb-1.5 text-[11px] font-medium text-muted">Clip shape</p>
        <div className="flex gap-1.5">
          {masks.map(([m, label]) => (
            <button key={m} aria-pressed={s.imageMask === m} onClick={() => engine.setImageMask(m)} className={cn(toggle, "text-[11px]", s.imageMask === m ? toggleOn : "border-border")}>{label}</button>
          ))}
        </div>
      </div>
      <input ref={input} type="file" hidden accept={ACCEPT} onChange={(e) => { void replace(e.target.files?.[0]); e.target.value = ""; }} />
      <Button variant="secondary" size="sm" className="w-full" loading={busy} onClick={() => input.current?.click()}>
        {!busy && <ImageUp className="h-4 w-4" />} Replace image
      </Button>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </PanelSection>
  );
}

function ObjectProperties({ s }: { s: SelectionSnapshot }) {
  const { engine } = useEditor();
  const isText = s.kind === "text";
  const isLine = s.kind === "line";
  const isImage = s.kind === "image";
  const hasFill = !isLine && !isImage;
  const hasStroke = !isText && !isImage;
  const disabled = s.locked;
  const arrange = "flex h-8 flex-1 items-center justify-center rounded-md border border-border text-muted transition-colors hover:bg-hover hover:text-foreground";

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="truncate text-sm font-semibold">{s.name}</p>
        {s.locked && <span className="flex items-center gap-1 text-[11px] text-muted"><Lock className="h-3 w-3" /> Locked</span>}
      </div>
      <PanelSection title="Arrange">
        <div className="flex gap-1.5">
          <button aria-label="Bring to front" title="Bring to front" onClick={() => engine.arrange("front")} className={arrange}><ArrowUpToLine className="h-4 w-4" /></button>
          <button aria-label="Bring forward" title="Bring forward" onClick={() => engine.arrange("forward")} className={arrange}><ChevronUp className="h-4 w-4" /></button>
          <button aria-label="Send backward" title="Send backward" onClick={() => engine.arrange("backward")} className={arrange}><ChevronDown className="h-4 w-4" /></button>
          <button aria-label="Send to back" title="Send to back" onClick={() => engine.arrange("back")} className={arrange}><ArrowDownToLine className="h-4 w-4" /></button>
        </div>
      </PanelSection>
      <PanelSection title="Position & size">
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="X" value={s.left} disabled={disabled} unit="px" onCommit={(v) => engine.setPosition(v, undefined)} decimals={1} />
          <NumberField label="Y" value={s.top} disabled={disabled} unit="px" onCommit={(v) => engine.setPosition(undefined, v)} decimals={1} />
          <NumberField label="W" value={s.width} min={1} disabled={disabled} unit="px" onCommit={(v) => engine.setSize(v, undefined)} decimals={1} />
          <NumberField label="H" value={s.height} min={1} disabled={disabled || isText} unit="px" onCommit={(v) => engine.setSize(undefined, v)} decimals={1} />
        </div>
        <NumberField label="∠" value={s.angle} min={-360} max={360} disabled={disabled} unit="°" decimals={1} onCommit={(v) => engine.updateSelected({ angle: v }, "now")} />
      </PanelSection>
      <PanelSection title="Appearance">
        <SliderField label="Opacity" value={Math.round(s.opacity * 100)} onChange={(v) => engine.updateSelected({ opacity: v / 100 })} />
        {hasFill && <ColorField label={isText ? "Color" : "Fill"} value={s.fill} onChange={(c) => engine.updateSelected({ fill: c })} />}
        {hasStroke && (
          <>
            <ColorField label="Stroke" value={s.stroke} swatches={false} onChange={(c) => engine.updateSelected({ stroke: c })} />
            <NumberField label="▭" value={s.strokeWidth} min={0} max={200} unit="px" decimals={1} onCommit={(v) => engine.updateSelected({ strokeWidth: v }, "now")} />
          </>
        )}
        {s.kind === "rect" && <NumberField label="◜" value={s.cornerRadius} min={0} max={1000} unit="px" decimals={1} onCommit={(v) => engine.setCornerRadius(v)} />}
      </PanelSection>
      {isText && <TextSection s={s} />}
      {isImage && <ImageSection s={s} />}
      <PanelSection title="Actions">
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" className="flex-1" onClick={() => void engine.duplicateSelected()}><Copy className="h-4 w-4" /> Duplicate</Button>
          <Button variant="secondary" size="sm" className="flex-1 text-danger hover:text-danger" onClick={() => engine.deleteSelected()}><Trash2 className="h-4 w-4" /> Delete</Button>
        </div>
      </PanelSection>
    </>
  );
}

function MultiProperties({ s }: { s: SelectionSnapshot }) {
  const { engine } = useEditor();
  return (
    <>
      <div className="border-b border-border px-4 py-3 text-sm font-semibold">{s.count} objects selected</div>
      <PanelSection title="Appearance">
        <SliderField label="Opacity" value={Math.round(s.opacity * 100)} onChange={(v) => engine.updateSelected({ opacity: v / 100 })} />
      </PanelSection>
      <PanelSection title="Actions">
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" className="flex-1" onClick={() => void engine.duplicateSelected()}><Copy className="h-4 w-4" /> Duplicate</Button>
          <Button variant="secondary" size="sm" className="flex-1 text-danger hover:text-danger" onClick={() => engine.deleteSelected()}><Trash2 className="h-4 w-4" /> Delete</Button>
        </div>
      </PanelSection>
    </>
  );
}

/** Context-sensitive properties. Reads engine snapshots; every edit goes straight to the canvas object. */
/** `whenEmpty` replaces the canvas settings shown when nothing is selected (presentations show slide settings). */
export function PropertiesPanel({ whenEmpty }: { whenEmpty?: React.ReactNode } = {}) {
  const s = useSelection();
  return (
    <div className="h-full overflow-y-auto" aria-label="Properties">
      {s.count === 0 ? (whenEmpty ?? <CanvasProperties />) : s.kind === "multi" ? <MultiProperties s={s} /> : <ObjectProperties s={s} />}
    </div>
  );
}