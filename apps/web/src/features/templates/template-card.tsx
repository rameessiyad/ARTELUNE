"use client";

import { Card } from "@/components/ui/card";
import { DesignThumbnail } from "@/components/ui/design-thumbnail";
import type { Template } from "@/types/design";

export function TemplateCard({ template }: { template: Template }) {
  return (
    <Card interactive className="overflow-hidden">
      <div className="aspect-[4/3] overflow-hidden border-b border-border">
        <DesignThumbnail variant={template.variant} colors={template.colors} />
      </div>
      <div className="p-3.5">
        <p className="truncate text-sm font-medium">{template.title}</p>
        <p className="mt-0.5 text-xs text-muted">{template.category} · {template.size}</p>
      </div>
    </Card>
  );
}
