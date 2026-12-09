"use client";

import { LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import type { Template } from "@/types/api";
import { TemplateCard } from "./template-card";
import { TemplatePreviewModal } from "./template-preview-modal";
import { TemplateGridSkeleton } from "./templates-view";
import { useTemplates } from "./use-templates";
import { useUseTemplate } from "./use-use-template";

const GRID = "grid grid-cols-1 gap-5 min-[520px]:grid-cols-2 lg:grid-cols-3";

/** Dashboard teaser: the newest templates, straight from the API. */
export function TemplateDiscovery() {
  const t = useTemplates({}, 3);
  const { useTemplate, busyId } = useUseTemplate();
  const [preview, setPreview] = useState<Template | null>(null);
  return (
    <section>
      <SectionHeader
        title="Discover templates"
        description="Professionally structured starting points."
        action={<Link href="/templates" className="text-sm font-medium text-primary hover:underline">Browse all</Link>}
      />
      {t.status === "loading" && t.items.length === 0 ? (
        <TemplateGridSkeleton count={3} className={GRID} />
      ) : t.items.length === 0 ? (
        <EmptyState icon={<LayoutTemplate className="h-6 w-6" />} title="No templates yet" description="Templates will appear here once they're added." />
      ) : (
        <div className={GRID}>
          <AnimatePresence initial={false}>
            {t.items.map((tpl) => <TemplateCard key={tpl.id} template={tpl} busy={busyId === tpl.id} onPreview={setPreview} onUse={useTemplate} onToggleFavorite={t.toggleFavorite} />)}
          </AnimatePresence>
        </div>
      )}
      <TemplatePreviewModal template={preview} busy={!!preview && busyId === preview.id} onClose={() => setPreview(null)} onUse={useTemplate} onToggleFavorite={t.toggleFavorite} />
    </section>
  );
}
