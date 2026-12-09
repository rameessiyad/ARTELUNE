import { DesignThumbnail } from "@/components/ui/design-thumbnail";
import { projectTypeMeta } from "@/config/project-types";
import type { Project } from "@/types/api";

const PALETTES: [string, string, string][] = [
  ["#7565F5", "#35BDEB", "#26C99A"],
  ["#11152B", "#7565F5", "#26C99A"],
  ["#35BDEB", "#26C99A", "#11152B"],
  ["#26C99A", "#E4F8F1", "#7565F5"],
  ["#7565F5", "#35BDEB", "#11152B"],
];

/** Placeholder artwork derived from the project's type and id until real renders exist. */
export function ProjectThumbnail({ project }: { project: Project }) {
  const hash = [...project.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return <DesignThumbnail variant={projectTypeMeta(project.project_type).variant} colors={PALETTES[hash % PALETTES.length]!} />;
}