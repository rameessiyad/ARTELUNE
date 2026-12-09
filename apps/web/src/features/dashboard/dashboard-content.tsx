"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { ProjectsContent } from "@/features/projects/projects-view";
import { useProjectActions } from "@/features/projects/projects-context";
import { useProjects } from "@/features/projects/use-projects";
import { TemplateDiscovery } from "@/features/templates/template-discovery";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { CategoryGrid } from "./category-grid";
import { StatsRow } from "./stats-row";
import { WelcomeHero } from "./welcome-hero";

/** Fetches the dashboard's project data once and shares it between stats and recent projects. */
export function DashboardContent() {
  const { current, status } = useWorkspace();
  const { createProject } = useProjectActions();
  const { state, retry } = useProjects({ workspaceId: current?.id, limit: 100 });

  if (status === "loading") return <Skeleton className="h-44 w-full rounded-lg" />;

  const items = state.data?.items ?? null;
  const recent = state.data ? { ...state, data: { ...state.data, items: state.data.items.slice(0, 4) } } : state;

  return (
    <div className="space-y-8">
      <WelcomeHero />
      <StatsRow projects={items} total={state.data?.total ?? null} />
      <CategoryGrid />
      <section>
        <SectionHeader title="Recent designs" action={<Link href="/designs" className="text-sm font-medium text-primary hover:underline">View all</Link>} />
        <ProjectsContent state={recent} retry={retry} filtering={false} onCreate={() => createProject()} />
      </section>
      <TemplateDiscovery />
    </div>
  );
}