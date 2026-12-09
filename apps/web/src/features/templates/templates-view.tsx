"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Heart, LayoutTemplate, Search, SearchX, TriangleAlert } from "lucide-react";
import { useCallback, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Template, TemplateSort } from "@/types/api";
import { TemplateCard } from "./template-card";
import { TemplatePreviewModal } from "./template-preview-modal";
import { useTemplateCategories, useTemplates } from "./use-templates";
import { useUseTemplate } from "./use-use-template";

export const TEMPLATE_GRID = "grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4";
const SORTS: { value: TemplateSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most favorited" },
  { value: "name", label: "Name A–Z" },
  { value: "oldest", label: "Oldest" },
];

export function TemplateGridSkeleton({ count = 8, className = TEMPLATE_GRID }: { count?: number; className?: string }) {
  return <div className={className}>{Array.from({ length: count }, (_, i) => <Skeleton key={i} className="aspect-[5/5] rounded-lg" />)}</div>;
}

function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "relative shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        active ? "border-transparent text-foreground" : "border-border bg-surface text-muted hover:border-primary/40 hover:text-foreground",
      )}
    >
      {active && <motion.span layoutId="template-chip" transition={transitions.base} className="absolute inset-0 rounded-full border border-primary/60 bg-primary-soft" />}
      <span className="relative flex items-center gap-1.5">{children}{count !== undefined && <span className="text-xs tabular-nums text-muted">{count}</span>}</span>
    </button>
  );
}

export function TemplatesView() {
  const t = useTemplates();
  const categories = useTemplateCategories();
  const { useTemplate, busyId } = useUseTemplate();
  const [preview, setPreview] = useState<Template | null>(null);
  const { filters, patch } = t;
  const allCount = categories.reduce((n, c) => n + c.count, 0);
  const filtering = !!filters.q.trim() || filters.category !== "all" || filters.favoritesOnly;

  const onPreview = useCallback((tpl: Template) => setPreview(tpl), []);
  const toggle = t.toggleFavorite;

  return (
    <>
      <PageHeader title="Templates" description="Start faster with professionally structured designs. Every template is fully editable." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-52 flex-1 sm:max-w-md">
          <span className="sr-only">Search templates</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input type="search" value={filters.q} onChange={(e) => patch({ q: e.target.value })} placeholder="Search templates…" className="h-9 bg-surface pl-9" />
        </label>
        <Select aria-label="Sort templates" value={filters.sort} onChange={(e) => patch({ sort: e.target.value as TemplateSort })}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </div>

      <div role="tablist" aria-label="Template categories" className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-2">
        <Chip active={filters.category === "all" && !filters.favoritesOnly} count={allCount || undefined} onClick={() => patch({ category: "all", favoritesOnly: false })}>All</Chip>
        <Chip active={filters.favoritesOnly} onClick={() => patch({ favoritesOnly: true })}><Heart className="h-3.5 w-3.5" /> Favorites</Chip>
        {categories.map((c) => (
          <Chip key={c.category} active={filters.category === c.category && !filters.favoritesOnly} count={c.count} onClick={() => patch({ category: c.category, favoritesOnly: false })}>{c.label}</Chip>
        ))}
      </div>

      {t.status === "loading" && t.items.length === 0 ? (
        <TemplateGridSkeleton />
      ) : t.status === "error" ? (
        <EmptyState icon={<TriangleAlert className="h-6 w-6" />} title="Couldn't load templates" description="Check your connection and try again." action={<Button variant="secondary" onClick={t.reload}>Retry</Button>} />
      ) : t.items.length === 0 ? (
        filters.favoritesOnly && !filters.q ? (
          <EmptyState icon={<Heart className="h-6 w-6" />} title="No favorites yet" description="Tap the heart on any template to save it here for later." action={<Button variant="secondary" onClick={() => patch({ favoritesOnly: false })}>Browse templates</Button>} />
        ) : filtering ? (
          <EmptyState icon={<SearchX className="h-6 w-6" />} title="No templates found" description="Try a different search or category." action={<Button variant="secondary" onClick={() => patch({ q: "", category: "all", favoritesOnly: false })}>Clear filters</Button>} />
        ) : (
          <EmptyState icon={<LayoutTemplate className="h-6 w-6" />} title="No templates yet" description="Templates will appear here once they're added." />
        )
      ) : (
        <>
          <p className="mb-3 text-xs text-muted" aria-live="polite">{t.total} {t.total === 1 ? "template" : "templates"}</p>
          <motion.div layout className={cn(TEMPLATE_GRID, t.status === "loading" && "opacity-60 transition-opacity")}>
            <AnimatePresence mode="popLayout" initial={false}>
              {t.items.map((tpl) => <TemplateCard key={tpl.id} template={tpl} busy={busyId === tpl.id} onPreview={onPreview} onUse={useTemplate} onToggleFavorite={toggle} />)}
            </AnimatePresence>
          </motion.div>
          {t.hasMore && <div className="mt-8 flex justify-center"><Button variant="secondary" onClick={() => void t.loadMore()} loading={t.loadingMore}>Load more templates</Button></div>}
        </>
      )}

      <TemplatePreviewModal
        template={preview}
        busy={!!preview && busyId === preview.id}
        onClose={() => setPreview(null)}
        onUse={useTemplate}
        onToggleFavorite={toggle}
      />
    </>
  );
}
