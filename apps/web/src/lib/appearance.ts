/** Appearance preferences: pure data + helpers (no React), shared by the provider, the settings UI and tests. */

export const APPEARANCE_KEY = "artelune.appearance";

export const ACCENTS = [
  { id: "violet", label: "Violet", swatch: ["#7a4ff0", "#0aa8d6"] },
  { id: "indigo", label: "Indigo", swatch: ["#4f5bd5", "#2f9bea"] },
  { id: "cyan", label: "Cyan", swatch: ["#0e7490", "#6366f1"] },
  { id: "emerald", label: "Emerald", swatch: ["#047857", "#0284c7"] },
  { id: "orange", label: "Orange", swatch: ["#c2410c", "#be123c"] },
  { id: "rose", label: "Rose", swatch: ["#e11d48", "#d97706"] },
] as const;

export const GRADIENTS = [
  { id: "accent", label: "Match accent", colors: null },
  { id: "aurora", label: "Aurora", colors: ["#7c5cff", "#22d3ee", "#34d399"] },
  { id: "sunset", label: "Sunset", colors: ["#f97316", "#e11d48", "#a855f7"] },
  { id: "ocean", label: "Ocean", colors: ["#2563eb", "#06b6d4", "#6366f1"] },
  { id: "meadow", label: "Meadow", colors: ["#10b981", "#84cc16", "#0ea5e9"] },
  { id: "ember", label: "Ember", colors: ["#ef4444", "#f59e0b", "#ec4899"] },
  { id: "midnight", label: "Midnight", colors: ["#4338ca", "#7c3aed", "#0ea5e9"] },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"] | "custom";
export type GradientId = (typeof GRADIENTS)[number]["id"];

export interface Appearance {
  accent: AccentId;
  /** #rrggbb, used when `accent` is "custom". */
  customAccent: string;
  gradient: GradientId;
  /** The soft gradient wash behind the app. */
  backdrop: boolean;
  /** "reduced" disables animation regardless of the OS setting. */
  motion: "system" | "reduced";
}

export const DEFAULT_APPEARANCE: Appearance = { accent: "violet", customAccent: "#7a4ff0", gradient: "accent", backdrop: true, motion: "system" };

const HEX = /^#[0-9a-f]{6}$/i;
const ACCENT_IDS: string[] = [...ACCENTS.map((a) => a.id), "custom"];
const GRADIENT_IDS: string[] = GRADIENTS.map((g) => g.id);

/** Reads stored preferences defensively: anything unknown falls back to the default for that field. */
export function parseAppearance(raw: string | null | undefined): Appearance {
  if (!raw) return DEFAULT_APPEARANCE;
  try {
    const v = JSON.parse(raw) as Partial<Appearance> | null;
    if (!v || typeof v !== "object") return DEFAULT_APPEARANCE;
    return {
      accent: ACCENT_IDS.includes(v.accent as string) ? (v.accent as AccentId) : DEFAULT_APPEARANCE.accent,
      customAccent: typeof v.customAccent === "string" && HEX.test(v.customAccent) ? v.customAccent : DEFAULT_APPEARANCE.customAccent,
      gradient: GRADIENT_IDS.includes(v.gradient as string) ? (v.gradient as GradientId) : DEFAULT_APPEARANCE.gradient,
      backdrop: typeof v.backdrop === "boolean" ? v.backdrop : DEFAULT_APPEARANCE.backdrop,
      motion: v.motion === "reduced" ? "reduced" : "system",
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/** Mirrors the preferences onto <html> as data attributes / a CSS variable (see globals.css). */
export function applyAppearance(a: Appearance, root: HTMLElement = document.documentElement) {
  root.dataset.accent = a.accent;
  root.dataset.gradient = a.gradient;
  root.dataset.backdrop = a.backdrop ? "on" : "off";
  root.dataset.motion = a.motion;
  if (a.accent === "custom") root.style.setProperty("--custom-accent", a.customAccent);
  else root.style.removeProperty("--custom-accent");
}

/**
 * Runs before first paint (inlined in <head>) so a saved accent never flashes the default.
 * Keep in sync with parseAppearance/applyAppearance; it validates every value it applies.
 */
export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var v=JSON.parse(localStorage.getItem(${JSON.stringify(APPEARANCE_KEY)})||"null");if(!v)return;var r=document.documentElement,d=r.dataset;
if(/^(violet|indigo|cyan|emerald|orange|rose|custom)$/.test(v.accent))d.accent=v.accent;
if(/^(accent|aurora|sunset|ocean|meadow|ember|midnight)$/.test(v.gradient))d.gradient=v.gradient;
if(v.backdrop===false)d.backdrop="off";
if(v.motion==="reduced")d.motion="reduced";
if(v.accent==="custom"&&/^#[0-9a-f]{6}$/i.test(v.customAccent))r.style.setProperty("--custom-accent",v.customAccent);
}catch(e){}})();`;
