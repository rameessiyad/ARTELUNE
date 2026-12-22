"use client";

import { cn } from "@/lib/utils";

/** Accessible on/off switch. */
export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      <button
        role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors", checked ? "border-transparent bg-primary" : "border-border bg-hover")}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-card transition-[left] duration-200", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </div>
  );
}
