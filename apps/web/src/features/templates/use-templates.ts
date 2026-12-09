"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api/client";
import { templatesApi } from "@/lib/api/templates";
import type { Template, TemplateCategory, TemplateCategoryInfo, TemplateSort } from "@/types/api";

export interface TemplateFilters {
  q: string;
  category: TemplateCategory | "all";
  sort: TemplateSort;
  favoritesOnly: boolean;
}
export const DEFAULT_TEMPLATE_FILTERS: TemplateFilters = { q: "", category: "all", sort: "newest", favoritesOnly: false };

const PAGE = 12;

/** Template catalogue with debounced search, incremental loading and optimistic favourites. */
export function useTemplates(initial: Partial<TemplateFilters> = {}, pageSize = PAGE) {
  const toast = useToast();
  const [filters, setFilters] = useState<TemplateFilters>({ ...DEFAULT_TEMPLATE_FILTERS, ...initial });
  const q = useDebouncedValue(filters.q, 250);
  const [items, setItems] = useState<Template[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const { category, sort, favoritesOnly } = filters;
  useEffect(() => {
    const c = new AbortController();
    setStatus("loading");
    templatesApi
      .list({ q, category, sort, favoritesOnly, limit: pageSize }, c.signal)
      .then((res) => { setItems(res.items); setTotal(res.total); setStatus("ready"); })
      .catch(() => !c.signal.aborted && setStatus("error"));
    return () => c.abort();
  }, [q, category, sort, favoritesOnly, pageSize, attempt]);

  const patch = useCallback((f: Partial<TemplateFilters>) => setFilters((cur) => ({ ...cur, ...f })), []);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const loadMore = useCallback(async () => {
    if (loadingMore || itemsRef.current.length >= total) return;
    setLoadingMore(true);
    try {
      const res = await templatesApi.list({ q, category, sort, favoritesOnly, limit: pageSize, offset: itemsRef.current.length });
      setItems((cur) => [...cur, ...res.items.filter((n) => !cur.some((c) => c.id === n.id))]);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't load more templates");
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, total, q, category, sort, favoritesOnly, pageSize, toast]);

  /** Flips the heart immediately, rolls back if the API call fails. Returns the new state. */
  const toggleFavorite = useCallback(async (t: Template) => {
    const next = !t.is_favorite;
    const apply = (value: boolean) =>
      setItems((cur) => {
        const mapped = cur.map((x) => (x.id === t.id ? { ...x, is_favorite: value } : x));
        return filters.favoritesOnly && !value ? mapped.filter((x) => x.id !== t.id) : mapped; // leaves the Favorites tab when un-hearted
      });
    apply(next);
    if (filters.favoritesOnly && !next) setTotal((n) => Math.max(0, n - 1));
    try {
      await (next ? templatesApi.favorite(t.id) : templatesApi.unfavorite(t.id));
      toast.success(next ? "Added to favorites" : "Removed from favorites");
      return next;
    } catch (err) {
      setItems((cur) => (cur.some((x) => x.id === t.id) ? cur.map((x) => (x.id === t.id ? { ...x, is_favorite: t.is_favorite } : x)) : [t, ...cur]));
      toast.error(err instanceof ApiError ? err.message : "Couldn't update favorites");
      return t.is_favorite;
    }
  }, [filters.favoritesOnly, toast]);

  return { filters, patch, items, total, status, loadingMore, hasMore: items.length < total, loadMore, reload, toggleFavorite };
}

export function useTemplateCategories() {
  const [categories, setCategories] = useState<TemplateCategoryInfo[]>([]);
  useEffect(() => {
    const c = new AbortController();
    templatesApi.categories(c.signal).then(setCategories).catch(() => undefined);
    return () => c.abort();
  }, []);
  return categories;
}
