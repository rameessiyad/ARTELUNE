"use client";

import { Check, Pipette, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { ACCENTS, GRADIENTS } from "@/lib/appearance";
import { cn } from "@/lib/utils";
import { useAppearance } from "./appearance-context";

const gradientCss = (c: readonly string[]) => `linear-gradient(120deg, ${c.join(", ")})`;
const ring = "ring-2 ring-primary ring-offset-2 ring-offset-surface";

function Group({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-border pt-5 first:border-0 first:pt-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

/** Theme, accent, gradient, backdrop and motion preferences with a live preview. Stored on this device. */
export function AppearanceSettings() {
  const { appearance: a, update, reset } = useAppearance();

  return (
    <Card className="space-y-5 p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold">Appearance</h2>
          <p className="mt-0.5 text-sm text-muted">Make ARTELUNE yours. Changes apply instantly and are saved on this device.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="h-3.5 w-3.5" /> Reset</Button>
      </div>

      <div aria-hidden className="hero-surface relative overflow-hidden rounded-lg p-4">
        <p className="text-xs font-medium text-white/70">Preview</p>
        <p className="font-display mt-1 text-lg font-semibold text-white">Create without limits.</p>
        <span className="btn-primary mt-3 inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">Create design</span>
      </div>

      <Group title="Theme">
        <ThemeSelector className="max-w-sm" />
      </Group>

      <Group title="Accent colour" description="Colours buttons, selection and highlights across the app and editor.">
        <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-3">
          {ACCENTS.map((c) => (
            <button key={c.id} role="radio" aria-checked={a.accent === c.id} aria-label={c.label} title={c.label} onClick={() => update({ accent: c.id })}
              className={cn("relative h-10 w-10 rounded-full transition-transform hover:scale-105", a.accent === c.id && ring)}
              style={{ backgroundImage: `linear-gradient(135deg, ${c.swatch[0]} 50%, ${c.swatch[1]} 50%)` }}>
              {a.accent === c.id && <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow" />}
            </button>
          ))}
          <label title="Custom colour" className={cn("relative flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-background pl-1 pr-3 text-xs font-medium transition-colors hover:border-primary/50", a.accent === "custom" && ring)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: a.customAccent }}><Pipette className="h-3.5 w-3.5 text-white mix-blend-difference" /></span>
            Custom
            <input type="color" aria-label="Custom accent colour" value={a.customAccent} onChange={(e) => update({ accent: "custom", customAccent: e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
        </div>
      </Group>

      <Group title="Gradient" description="Tints the background glow and the dashboard banner.">
        <div role="radiogroup" aria-label="Gradient preset" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {GRADIENTS.map((g) => (
            <button key={g.id} role="radio" aria-checked={a.gradient === g.id} onClick={() => update({ gradient: g.id })}
              className={cn("group overflow-hidden rounded-md border border-border bg-background text-left transition-colors hover:border-primary/50", a.gradient === g.id && "border-primary ring-1 ring-primary")}>
              <span className="block h-9 w-full" style={{ backgroundImage: g.colors ? gradientCss(g.colors) : "linear-gradient(120deg, var(--a1), var(--a2))" }} />
              <span className="block px-2.5 py-1.5 text-xs font-medium">{g.label}</span>
            </button>
          ))}
        </div>
      </Group>

      <Group title="Experience">
        <div className="space-y-4">
          <Switch label="Ambient background" description="A soft colour wash behind the workspace." checked={a.backdrop} onChange={(v) => update({ backdrop: v })} />
          <Switch label="Reduce motion" description="Turns off animations, regardless of your system setting." checked={a.motion === "reduced"} onChange={(v) => update({ motion: v ? "reduced" : "system" })} />
        </div>
      </Group>
    </Card>
  );
}
