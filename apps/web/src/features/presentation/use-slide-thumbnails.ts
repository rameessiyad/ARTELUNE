"use client";

import { useEffect, useRef, useState } from "react";
import { renderPng } from "@/features/editor/engine/export";
import { fromStoredJson } from "@/features/editor/engine/serialization";
import { resolveAssetUrl } from "@/lib/api/assets";
import type { DeckSlide } from "./engine/deck";

const THUMB_WIDTH = 240; // rendered at 2x the displayed size so thumbnails stay crisp

/**
 * Renders slide thumbnails offscreen with the same renderer used for PNG export (so they match what you see),
 * one at a time, only for slides whose content or the deck size changed. Returns object URLs by slide id.
 */
export function useSlideThumbnails(slides: DeckSlide[], width: number, height: number) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const cache = useRef(new Map<string, { key: string; url: string }>());
  const latest = useRef({ slides, width, height });
  latest.current = { slides, width, height };
  const running = useRef(false);

  useEffect(() => {
    if (running.current) return; // the running loop re-checks `latest` when it finishes
    running.current = true;
    let cancelled = false;
    (async () => {
      for (;;) {
        const { slides: list, width: w, height: h } = latest.current;
        const live = new Set(list.map((s) => s.id));
        let changed = false;
        for (const [id, entry] of cache.current) {
          if (!live.has(id)) { URL.revokeObjectURL(entry.url); cache.current.delete(id); changed = true; }
        }
        const stale = list.find((s) => cache.current.get(s.id)?.key !== `${s.thumbRev}:${w}x${h}`);
        if (changed) setUrls(Object.fromEntries([...cache.current].map(([id, e]) => [id, e.url])));
        if (!stale || cancelled) break;
        try {
          const blob = await renderPng(
            { json: fromStoredJson(stale.canvas_json, resolveAssetUrl) as never, width: w, height: h, background: stale.background_color },
            { scale: Math.min(1, THUMB_WIDTH / w), transparent: false },
          );
          const url = URL.createObjectURL(blob);
          const old = cache.current.get(stale.id);
          if (old) URL.revokeObjectURL(old.url);
          cache.current.set(stale.id, { key: `${stale.thumbRev}:${w}x${h}`, url });
        } catch {
          // A slide that can't render keeps its previous thumbnail (or none); never retry in a tight loop.
          const old = cache.current.get(stale.id);
          cache.current.set(stale.id, { key: `${stale.thumbRev}:${w}x${h}`, url: old?.url ?? "" });
        }
        if (!cancelled) setUrls(Object.fromEntries([...cache.current].filter(([, e]) => e.url).map(([id, e]) => [id, e.url])));
      }
      running.current = false;
    })();
    return () => { cancelled = true; running.current = false; };
  }, [slides, width, height]);

  useEffect(() => {
    const c = cache.current;
    return () => { c.forEach((e) => e.url && URL.revokeObjectURL(e.url)); c.clear(); };
  }, []);

  return urls;
}
