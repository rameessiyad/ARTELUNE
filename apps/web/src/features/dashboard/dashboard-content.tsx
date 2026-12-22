"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { ProjectsContent } from "@/features/projects/projects-view";
import { useProjectActions } from "@/features/projects/projects-context";
import { useProjects } from "@/features/projects/use-projects";
import { TemplateShelf } from "@/features/templates/template-shelf";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { QuickCreate } from "./quick-create";
import { StatsRow } from "./stats-row";
import { StudiosRow } from "./studios-row";
import { WelcomeHero } from "./welcome-hero";

/** Fetches the dashboard's project data once and shares it between stats and recent projects. */
export function DashboardContent() {
  const { current, status } = useWorkspace();
  const { createProject } = useProjectActions();
  const { state, retry } = useProjects({ workspaceId: current?.id, limit: 100 });

  if (status === "loading") return <Skeleton className="h-64 w-full rounded-xl" />;

  const items = state.data?.items ?? null;
  const recent = state.data ? { ...state, data: { ...state.data, items: state.data.items.slice(0, 4) } } : state;

  return (
    <div className="space-y-10">
      <WelcomeHero />
      <StatsRow projects={items} total={state.data?.total ?? null} />
      <QuickCreate />
      <section>
        <SectionHeader title="Continue working" description="Your most recently edited designs." action={<Link href="/designs" className="text-sm font-medium text-primary hover:underline">View all</Link>} />
        <ProjectsContent state={recent} retry={retry} filtering={false} onCreate={() => createProject()} />
      </section>
      <TemplateShelf title="Your favourite templates" description="Templates you've hearted." filters={{ favoritesOnly: true }} hideWhenEmpty empty={{ title: "", description: "" }} />
      <StudiosRow />
      <TemplateShelf title="Popular templates" description="The most favourited starting points." filters={{ sort: "popular" }} empty={{ title: "No templates yet", description: "Templates will appear here once they're added." }} />
    </div>
  );
}
