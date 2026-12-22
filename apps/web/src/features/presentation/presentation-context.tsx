"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { DeckController } from "./engine/controller";
import type { DeckState, DeckStore } from "./engine/deck";

export interface PresentationContextValue {
  store: DeckStore;
  controller: DeckController;
}

export const PresentationContext = createContext<PresentationContextValue | null>(null);

export function usePresentation() {
  const ctx = useContext(PresentationContext);
  if (!ctx) throw new Error("usePresentation must be used within the presentation editor");
  return ctx;
}

/** Subscribes to the deck (slide order, metadata, active slide). */
export function useDeck(): DeckState {
  const { store } = usePresentation();
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}
