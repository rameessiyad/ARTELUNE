"use client";

import { AnimatePresence } from "framer-motion";
import { LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import type { Template } from "@/types/api";
import { TemplateCard } from "./template-card";
import { TemplatePreviewModal } from "./template-preview-modal";
import { TemplateGridSkeleton } from "./templates-view";
import { useTemplates, type TemplateFilters } from "./use-templates";
import { useUseTemplate } from "./use-use-template";

const GRID = "grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 lg:grid-cols-4";

interface ShelfProps {
  title: string;
  description: string;
  filters?: Partial<TemplateFilters>;
  count?: number;
  empty: { title: string; description: string };
  /** Hide the whole shelf when there is nothing to show (used for optional shelves like favourites). */
  hideWhenEmpty?: boolean;
  browseHref?: string;
}

/** A horizontal teaser of templates for the dashboard, straight from the API. */
export function TemplateShelf({ title, description, filters, count = 4, empty, hideWhenEmpty, browseHref = "/templates" }: ShelfProps) {
  const t = useTemplates(filters, count);
  const { useTemplate, busyId } = useUseTemplate();
  const [preview, setPreview] = useState<Template | null>(null);

  if (hideWhenEmpty && t.status !== "loading" && t.items.length === 0) return null;

  return (
    <section>
      <SectionHeader title={title} description={description} action={<Link href={browseHref} className="text-sm font-medium text-primary hover:underline">View all</Link>} />
      {t.status === "loading" && t.items.length === 0 ? (
        <TemplateGridSkeleton count={count} className={GRID} />
      ) : t.status === "error" ? (
        <EmptyState icon={<LayoutTemplate className="h-6 w-6" />} title="Couldn't load templates" description="Check your connection and try again." />
      ) : t.items.length === 0 ? (
        <EmptyState icon={<LayoutTemplate className="h-6 w-6" />} title={empty.title} description={empty.description} />
      ) : (
        <div className={GRID}>
          <AnimatePresence initial={false}>
            {t.items.slice(0, count).map((tpl) => <TemplateCard key={tpl.id} template={tpl} busy={busyId === tpl.id} onPreview={setPreview} onUse={useTemplate} onToggleFavorite={t.toggleFavorite} />)}
          </AnimatePresence>
        </div>
      )}
      <TemplatePreviewModal template={preview} busy={!!preview && busyId === preview.id} onClose={() => setPreview(null)} onUse={useTemplate} onToggleFavorite={t.toggleFavorite} />
    </section>
  );
}
