"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { APPEARANCE_KEY, DEFAULT_APPEARANCE, applyAppearance, parseAppearance, type Appearance } from "@/lib/appearance";

interface AppearanceApi {
  appearance: Appearance;
  update: (patch: Partial<Appearance>) => void;
  reset: () => void;
}

const AppearanceContext = createContext<AppearanceApi | null>(null);

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error("useAppearance must be used within AppearanceProvider");
  return ctx;
}

/** Accent, gradient, backdrop and motion preferences. Stored on this device; applied to <html> instantly. */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE);

  useEffect(() => {
    const stored = parseAppearance(window.localStorage.getItem(APPEARANCE_KEY));
    setAppearance(stored);
    applyAppearance(stored);
  }, []);

  const commit = useCallback((next: Appearance) => {
    setAppearance(next);
    applyAppearance(next);
    try { window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next)); } catch { /* private mode: the change still applies for this session */ }
  }, []);

  const value = useMemo<AppearanceApi>(
    () => ({ appearance, update: (patch) => commit({ ...appearance, ...patch }), reset: () => commit(DEFAULT_APPEARANCE) }),
    [appearance, commit],
  );
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}
