import { resolveAssetUrl } from "@/lib/api/assets";
import { cn } from "@/lib/utils";
import type { Template } from "@/types/api";

/** Vector thumbnail rendered from the template's own design (tiny SVG, never the full-size artwork). */
export function TemplateImage({ template, className, priority }: { template: Pick<Template, "name" | "thumbnail_url" | "canvas_width" | "canvas_height">; className?: string; priority?: boolean }) {
  if (!template.thumbnail_url) return <div className={cn("flex items-center justify-center bg-hover text-xs text-muted", className)} style={{ aspectRatio: `${template.canvas_width}/${template.canvas_height}` }}>No preview</div>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolveAssetUrl(template.thumbnail_url)}
      alt={`${template.name} template preview`}
      width={template.canvas_width}
      height={template.canvas_height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={cn("block max-h-full max-w-full object-contain", className)}
    />
  );
}
