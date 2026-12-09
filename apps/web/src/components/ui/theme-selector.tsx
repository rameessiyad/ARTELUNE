"use client";

import { motion } from "framer-motion";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

const options = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

/** Light / Dark / System segmented control. Fades colors briefly via `.theme-transitioning`. */
export function ThemeSelector({ className, compact }: { className?: string; compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted ? theme : undefined; // avoid SSR/client mismatch

  const select = (value: string) => {
    const root = document.documentElement;
    root.classList.add("theme-transitioning");
    setTheme(value);
    window.setTimeout(() => root.classList.remove("theme-transitioning"), 300);
  };

  return (
    <div role="radiogroup" aria-label="Theme" className={cn("grid grid-cols-3 gap-1 rounded-md bg-background p-1", className)}>
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          role="radio"
          aria-checked={active === value}
          onClick={() => select(value)}
          className={cn(
            "relative flex h-8 items-center justify-center gap-1.5 rounded-[7px] text-xs font-medium transition-colors",
            active === value ? "text-foreground" : "text-muted hover:text-foreground",
          )}
        >
          {active === value && (
            <motion.span layoutId={`theme-pill-${compact ? "c" : "f"}`} transition={transitions.base} className="absolute inset-0 rounded-[7px] border border-border bg-surface shadow-card" />
          )}
          <Icon className="relative h-3.5 w-3.5" />
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}