"use client";

import { motion } from "framer-motion";
import { Eye, Heart, Loader2 } from "lucide-react";
import { memo } from "react";
import { Button } from "@/components/ui/button";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Template } from "@/types/api";
import { TemplateImage } from "./template-image";

interface Props {
  template: Template;
  busy: boolean;
  onPreview: (t: Template) => void;
  onUse: (t: Template) => void;
  onToggleFavorite: (t: Template) => void;
}

export const TemplateCard = memo(function TemplateCard({ template: t, busy, onPreview, onUse, onToggleFavorite }: Props) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      whileHover={{ y: -4 }}
      transition={transitions.base}
      className="group relative overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-hover"
    >
      <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden border-b border-border bg-workspace/60 p-4">
        <button onClick={() => onPreview(t)} aria-label={`Preview ${t.name}`} className="flex h-full w-full items-center justify-center focus-visible:outline-offset-4">
          <TemplateImage template={t} className="rounded-[3px] shadow-hover transition-transform duration-300 group-hover:scale-[1.03]" />
        </button>

        <Button
          variant="secondary" size="sm" icon aria-pressed={t.is_favorite} aria-label={t.is_favorite ? `Remove ${t.name} from favorites` : `Add ${t.name} to favorites`}
          onClick={() => onToggleFavorite(t)}
          className={cn("absolute right-2.5 top-2.5 h-8 w-8 bg-surface/90 backdrop-blur", !t.is_favorite && "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100")}
        >
          <Heart className={cn("h-4 w-4 transition-colors", t.is_favorite && "fill-current text-danger")} />
        </Button>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex gap-2 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 max-sm:hidden sm:translate-y-1 sm:focus-within:opacity-100">
          <Button size="sm" variant="secondary" onClick={() => onPreview(t)} className="pointer-events-auto flex-1 bg-surface/95 backdrop-blur"><Eye className="h-4 w-4" /> Preview</Button>
          <Button size="sm" onClick={() => onUse(t)} loading={busy} className="pointer-events-auto flex-1">Use template</Button>
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 p-3.5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium" title={t.name}>{t.name}</h3>
          <p className="mt-0.5 truncate text-xs text-muted">{t.category_label} · {t.canvas_width} × {t.canvas_height}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => onUse(t)} disabled={busy} className="h-7 shrink-0 px-2 text-xs sm:hidden" aria-label={`Use ${t.name}`}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Use"}
        </Button>
      </div>
    </motion.article>
  );
});
