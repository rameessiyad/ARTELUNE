"use client";

import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card } from "@/components/ui/card";
import { AppearanceSettings } from "@/features/appearance/appearance-settings";
import { useAuth } from "@/features/auth/auth-context";
import { MembersCard, WorkspaceDetailsCard } from "@/features/workspace/workspace-settings";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { initials } from "@/lib/format";

/** Signed-in account summary: banner, avatar, identity and role in the current workspace. */
function AccountCard() {
  const { user } = useAuth();
  const { current } = useWorkspace();
  return (
    <Card className="overflow-hidden">
      <div aria-hidden className="hero-surface h-20" />
      <div className="px-6 pb-6">
        <span className="-mt-8 flex h-16 w-16 items-center justify-center rounded-full border-4 border-surface bg-gradient-to-br from-primary to-primary-2 font-display text-lg font-semibold text-primary-foreground shadow-card">
          {initials(user?.full_name ?? "")}
        </span>
        <h2 className="font-display mt-3 truncate text-lg font-semibold">{user?.full_name}</h2>
        <p className="truncate text-sm text-muted">{user?.email}</p>
        {current && (
          <p className="mt-4 flex items-center justify-between rounded-md bg-hover px-3 py-2 text-xs">
            <span className="text-muted">Workspace</span>
            <span className="truncate pl-3 font-medium">{current.name} · <span className="capitalize">{current.role}</span></span>
          </p>
        )}
      </div>
    </Card>
  );
}

/** Two columns on desktop (preferences left, identity and people right) so the page uses the full width. */
export function SettingsContent() {
  return (
    <Stagger className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <StaggerItem><AppearanceSettings /></StaggerItem>
      </div>
      <div className="space-y-5">
        <StaggerItem><AccountCard /></StaggerItem>
        <StaggerItem><WorkspaceDetailsCard /></StaggerItem>
        <StaggerItem><MembersCard /></StaggerItem>
      </div>
    </Stagger>
  );
}
