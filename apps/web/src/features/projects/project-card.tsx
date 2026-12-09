"use client";

import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dropdown } from "@/components/ui/dropdown";
import { projectTypeMeta } from "@/config/project-types";
import { timeAgo } from "@/lib/format";
import type { Project } from "@/types/api";
import { useProjectActions } from "./projects-context";
import { ProjectThumbnail } from "./project-thumbnail";

const item = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors hover:bg-hover";

export function ProjectCard({ project }: { project: Project }) {
  const { editProject, deleteProject } = useProjectActions();
  const router = useRouter();
  const open = () => router.push(`/editor/${project.id}`);
  return (
    <Card interactive onClick={open} className="group relative">
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-lg border-b border-border">
        <ProjectThumbnail project={project} />
      </div>
      <div className="absolute right-2 top-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100" onClick={(e) => e.stopPropagation()}>
        <Dropdown
          className="w-40"
          renderTrigger={({ toggle, open }) => (
            <Button variant="secondary" size="sm" icon aria-label={`Actions for ${project.name}`} aria-expanded={open} onClick={toggle} className="h-7 w-7">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          )}
        >
          {(close) => (
            <>
              <button className={item} onClick={() => { close(); open(); }}><ExternalLink className="h-4 w-4 text-muted" /> Open editor</button>
                <button className={item} onClick={() => { close(); editProject(project); }}><Pencil className="h-4 w-4 text-muted" /> Edit details</button>
              <button className={`${item} text-danger`} onClick={() => { close(); deleteProject(project); }}><Trash2 className="h-4 w-4" /> Delete</button>
            </>
          )}
        </Dropdown>
      </div>
      <div className="p-3.5">
        <p className="truncate text-sm font-medium">{project.name}</p>
        <p className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">{projectTypeMeta(project.project_type).label}</span>
          <span className="shrink-0">Edited {timeAgo(project.updated_at)}</span>
        </p>
      </div>
    </Card>
  );
}