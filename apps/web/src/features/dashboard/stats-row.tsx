"use client";

import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMembers } from "@/features/workspace/use-members";
import { useWorkspace } from "@/features/workspace/workspace-context";
import type { Project } from "@/types/api";
import { BackendStatusCard } from "./backend-status-card";

const WEEK_MS = 7 * 24 * 3600 * 1000;

function Stat({ label, value, hint }: { label: string; value: string | number | null; hint: string }) {
  return (
    <Card className="h-full p-5">
      <p className="text-sm text-muted">{label}</p>
      {value === null ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>}
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </Card>
  );
}

/** Usage stats derived from real data: nothing here is invented. */
export function StatsRow({ projects, total }: { projects: Project[] | null; total: number | null }) {
  const { current } = useWorkspace();
  const { members } = useMembers(current?.id);
  const updatedThisWeek = projects ? projects.filter((p) => Date.now() - new Date(p.updated_at).getTime() < WEEK_MS).length : null;

  return (
    <Stagger delay={0.1} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StaggerItem><Stat label="Projects" value={total} hint={current ? `in ${current.name}` : ""} /></StaggerItem>
      <StaggerItem><Stat label="Updated this week" value={updatedThisWeek} hint="Recently edited" /></StaggerItem>
      <StaggerItem><Stat label="Team members" value={members?.length ?? null} hint="With workspace access" /></StaggerItem>
      <StaggerItem><BackendStatusCard /></StaggerItem>
    </Stagger>
  );
}