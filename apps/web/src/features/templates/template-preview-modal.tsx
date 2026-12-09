"use client";

import { Heart, Ruler, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { Template } from "@/types/api";
import { TemplateImage } from "./template-image";

interface Props {
  template: Template | null;
  busy: boolean;
  onClose: () => void;
  onUse: (t: Template) => void;
  onToggleFavorite: (t: Template) => Promise<boolean>;
}

export function TemplatePreviewModal({ template, busy, onClose, onUse, onToggleFavorite }: Props) {
  const [shown, setShown] = useState<Template | null>(null); // survives the exit animation
  const [fav, setFav] = useState(false);
  useEffect(() => { if (template) { setShown(template); setFav(template.is_favorite); } }, [template]);
  const t = template ?? shown;

  return (
    <Modal open={!!template} onClose={onClose} size="xl" title={t?.name ?? "Template"}>
      {t && (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="flex max-h-[62dvh] min-h-64 items-center justify-center rounded-lg border border-border bg-workspace/60 p-5">
            <TemplateImage template={t} priority className="max-h-[calc(62dvh-2.5rem)] rounded-[3px] shadow-pop" />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary"><Tag className="h-3 w-3" /> {t.category_label}</span>
            <h3 className="mt-3 text-xl font-semibold tracking-tight">{t.name}</h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted"><Ruler className="h-4 w-4" /> {t.canvas_width} × {t.canvas_height} px</p>
            <p className="mt-4 text-sm leading-relaxed text-muted">{t.description || "A ready-made starting point you can customize freely."}</p>
            <p className="mt-4 text-xs leading-relaxed text-muted">Using this template creates your own editable copy. The original is never changed.</p>
            <div className="mt-auto flex flex-col gap-2.5 pt-6 sm:flex-row md:flex-col lg:flex-row">
              <Button size="lg" className="flex-1" loading={busy} onClick={() => onUse(t)}>Use this template</Button>
              <Button size="lg" variant="secondary" aria-pressed={fav} onClick={async () => setFav(await onToggleFavorite({ ...t, is_favorite: fav }))}>
                <Heart className={cn("h-4 w-4", fav && "fill-current text-danger")} /> {fav ? "Favorited" : "Favorite"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
