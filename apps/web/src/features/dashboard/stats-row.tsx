"use client";

import { CalendarClock, FolderKanban, Images, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMembers } from "@/features/workspace/use-members";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { assetsApi } from "@/lib/api/assets";
import type { Project } from "@/types/api";

const WEEK_MS = 7 * 24 * 3600 * 1000;

function Stat({ label, value, hint, icon: Icon }: { label: string; value: string | number | null; hint: string; icon: LucideIcon }) {
  return (
    <Card className="h-full p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-soft text-primary"><Icon className="h-4 w-4" /></span>
      </div>
      {value === null ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="font-display mt-3 text-3xl font-semibold tracking-tight">{value}</p>}
      <p className="mt-1 truncate text-xs text-muted">{hint}</p>
    </Card>
  );
}

/** Total assets in the workspace (one cheap list call: we only need `total`). */
function useAssetCount(workspaceId: string | undefined) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!workspaceId) return;
    const c = new AbortController();
    setCount(null);
    assetsApi.list(workspaceId, { limit: 1 }, c.signal).then((r) => setCount(r.total)).catch(() => undefined);
    return () => c.abort();
  }, [workspaceId]);
  return count;
}

/** Workspace stats derived from real data: nothing here is invented. */
export function StatsRow({ projects, total }: { projects: Project[] | null; total: number | null }) {
  const { current } = useWorkspace();
  const { members } = useMembers(current?.id);
  const assets = useAssetCount(current?.id);
  const updatedThisWeek = projects ? projects.filter((p) => Date.now() - new Date(p.updated_at).getTime() < WEEK_MS).length : null;

  return (
    <Stagger delay={0.1} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StaggerItem><Stat icon={FolderKanban} label="Designs" value={total} hint={current ? `in ${current.name}` : ""} /></StaggerItem>
      <StaggerItem><Stat icon={CalendarClock} label="Active this week" value={updatedThisWeek} hint="Edited in the last 7 days" /></StaggerItem>
      <StaggerItem><Stat icon={Images} label="Assets" value={assets} hint="In your library" /></StaggerItem>
      <StaggerItem><Stat icon={Users} label="Team" value={members?.length ?? null} hint="With workspace access" /></StaggerItem>
    </Stagger>
  );
}
