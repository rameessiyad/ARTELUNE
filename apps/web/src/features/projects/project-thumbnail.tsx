import { DesignThumbnail } from "@/components/ui/design-thumbnail";
import { projectTypeMeta } from "@/config/project-types";
import { resolveAssetUrl } from "@/lib/api/assets";
import type { Project } from "@/types/api";

const PALETTES: [string, string, string][] = [
  ["#7565F5", "#35BDEB", "#26C99A"],
  ["#11152B", "#7565F5", "#26C99A"],
  ["#35BDEB", "#26C99A", "#11152B"],
  ["#26C99A", "#E4F8F1", "#7565F5"],
  ["#7565F5", "#35BDEB", "#11152B"],
];

/** The project's thumbnail (set when created from a template), else placeholder artwork derived from its type and id. */
export function ProjectThumbnail({ project }: { project: Project }) {
  if (project.thumbnail_url) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-workspace/60 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={resolveAssetUrl(project.thumbnail_url)} alt="" loading="lazy" decoding="async" draggable={false} className="max-h-full max-w-full rounded-[3px] object-contain shadow-hover" />
      </div>
    );
  }
  const hash = [...project.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return <DesignThumbnail variant={projectTypeMeta(project.project_type).variant} colors={PALETTES[hash % PALETTES.length]!} />;
}
