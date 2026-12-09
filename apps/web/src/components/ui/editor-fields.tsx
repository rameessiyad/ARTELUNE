"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const baseInput =
  "h-8 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50";

/** Numeric input that commits on Enter/blur (not on every keystroke) and reverts on Escape. */
export function NumberField({ label, value, onCommit, min, max, step = 1, unit, disabled, className, decimals = 0 }: {
  label: string; value: number; onCommit: (v: number) => void; min?: number; max?: number; step?: number; unit?: string; disabled?: boolean; className?: string; decimals?: number;
}) {
  const fmt = (v: number) => String(Number(v.toFixed(decimals)));
  const [draft, setDraft] = useState(fmt(value));
  useEffect(() => setDraft(fmt(value)), [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = () => {
    const n = Number(draft);
    if (!Number.isFinite(n) || draft.trim() === "") return setDraft(fmt(value));
    const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    setDraft(fmt(clamped));
    if (clamped !== value) onCommit(clamped);
  };
  return (
    <label className={cn("flex items-center gap-2", className)}>
      <span className="w-4 shrink-0 text-center text-[11px] font-medium text-muted" aria-hidden>{label}</span>
      <span className="relative flex-1">
        <input
          aria-label={label}
          inputMode="decimal"
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            else if (e.key === "Escape") { setDraft(fmt(value)); (e.target as HTMLInputElement).blur(); }
            else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const next = (Number(draft) || 0) + (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1);
              const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next));
              setDraft(fmt(clamped));
              onCommit(clamped);
            }
          }}
          className={cn(baseInput, unit && "pr-6")}
        />
        {unit && <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted">{unit}</span>}
      </span>
    </label>
  );
}

const SWATCHES = ["#11152B", "#FFFFFF", "#7565F5", "#35BDEB", "#26C99A", "#F5A623", "#E5484D", "#F4F5FC"];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Native color picker + hex input + brand swatches. */
export function ColorField({ label, value, onChange, swatches = true, allowTransparent, onTransparent, transparent }: {
  label: string; value: string; onChange: (hex: string) => void; swatches?: boolean; allowTransparent?: boolean; onTransparent?: () => void; transparent?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const normalized = HEX.test(value) ? value : "#000000";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="w-14 shrink-0 text-[11px] font-medium text-muted">{label}</span>
        <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border" style={{ background: transparent ? "repeating-conic-gradient(#d9dbe6 0% 25%, #fff 0% 50%) 50% / 10px 10px" : normalized }}>
          <input type="color" aria-label={`${label} color`} value={normalized} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        <input
          aria-label={`${label} hex`}
          value={transparent ? "Transparent" : draft.toUpperCase()}
          disabled={transparent}
          onChange={(e) => {
            const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
            setDraft(v);
            if (HEX.test(v)) onChange(v.toUpperCase());
          }}
          onBlur={() => setDraft(value)}
          maxLength={7}
          className={cn(baseInput, "font-mono uppercase")}
        />
      </div>
      {(swatches || allowTransparent) && (
        <div className="flex flex-wrap gap-1.5 pl-16">
          {swatches && SWATCHES.map((c) => (
            <button key={c} type="button" aria-label={`Use ${c}`} onClick={() => onChange(c)} style={{ background: c }}
              className={cn("h-5 w-5 rounded-full border border-border transition-transform hover:scale-110", !transparent && value.toUpperCase() === c && "ring-2 ring-primary ring-offset-1 ring-offset-surface")} />
          ))}
          {allowTransparent && (
            <button type="button" onClick={onTransparent} className={cn("h-5 rounded-full border border-border px-2 text-[10px] text-muted hover:text-foreground", transparent && "border-primary text-primary")}>None</button>
          )}
        </div>
      )}
    </div>
  );
}

export function SliderField({ label, value, onChange, min = 0, max = 100, unit = "%" }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; unit?: string }) {
  return (
    <label className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-[11px] font-medium text-muted">{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-1.5 flex-1 cursor-pointer accent-primary" aria-label={label} />
      <span className="w-10 text-right text-xs tabular-nums text-muted">{Math.round(value)}{unit}</span>
    </label>
  );
}

export function PanelSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border px-4 py-4 last:border-b-0">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}