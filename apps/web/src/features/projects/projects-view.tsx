"use client";

import { FolderOpen, Plus, Search, SearchX, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PROJECT_TYPES } from "@/config/project-types";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import type { ProjectType } from "@/types/api";
import { ProjectGrid, ProjectGridSkeleton } from "./project-grid";
import { useProjectActions } from "./projects-context";
import { useProjects } from "./use-projects";

/** Full project browser: search, category filter, loading / error / empty states. */
export function ProjectsView() {
  const { current } = useWorkspace();
  const { createProject } = useProjectActions();
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [search, setSearch] = useState(urlQuery);
  useEffect(() => setSearch(urlQuery), [urlQuery]); // the topbar search navigates here with ?q=
  const [type, setType] = useState<ProjectType | "all">("all");
  const q = useDebouncedValue(search.trim(), 300);
  const { state, retry } = useProjects({ workspaceId: current?.id, type, q, limit: 100 });
  const filtering = type !== "all" || q !== "";

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by category">
          {[{ value: "all" as const, label: "All" }, ...PROJECT_TYPES].map((t) => (
            <button key={t.value} role="tab" aria-selected={type === t.value} onClick={() => setType(t.value)}
              className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors", type === t.value ? "border-primary/60 bg-primary-soft font-medium text-foreground" : "border-border bg-surface text-muted hover:border-primary/40 hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>
        <label className="relative w-full lg:w-72">
          <span className="sr-only">Search projects</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects…"
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm placeholder:text-muted/80 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </label>
      </div>

      <ProjectsContent state={state} retry={retry} filtering={filtering}
        onCreate={() => createProject()} onClear={() => { setSearch(""); setType("all"); }} />
    </div>
  );
}

export function ProjectsContent({ state, retry, filtering, onCreate, onClear }: {
  state: ReturnType<typeof useProjects>["state"]; retry: () => void; filtering: boolean; onCreate: () => void; onClear?: () => void;
}) {
  if (!state.data) {
    if (state.status === "error") {
      return <EmptyState icon={<TriangleAlert className="h-6 w-6" strokeWidth={1.75} />} title="Couldn't load your projects" description={state.message} action={<Button variant="secondary" onClick={retry}>Try again</Button>} />;
    }
    return <ProjectGridSkeleton />;
  }
  if (state.data.items.length === 0) {
    return filtering ? (
      <EmptyState icon={<SearchX className="h-6 w-6" strokeWidth={1.75} />} title="No matching projects" description="Try a different search or category." action={onClear && <Button variant="secondary" onClick={onClear}>Clear filters</Button>} />
    ) : (
      <EmptyState icon={<FolderOpen className="h-6 w-6" strokeWidth={1.75} />} title="No designs yet" description="Your designs will appear here. Create your first one to get started." action={<Button onClick={onCreate}><Plus className="h-4 w-4" /> Create New Design</Button>} />
    );
  }
  return (
    <div className={cn("transition-opacity", state.status === "loading" && "opacity-70")}>
      <ProjectGrid projects={state.data.items} />
    </div>
  );
}