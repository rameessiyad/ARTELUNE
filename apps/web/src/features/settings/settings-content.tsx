"use client";

import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card } from "@/components/ui/card";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { useAuth } from "@/features/auth/auth-context";
import { MembersCard, WorkspaceDetailsCard } from "@/features/workspace/workspace-settings";

export function SettingsContent() {
  const { user } = useAuth();
  return (
    <Stagger className="max-w-3xl space-y-5">
      <StaggerItem><WorkspaceDetailsCard /></StaggerItem>
      <StaggerItem><MembersCard /></StaggerItem>
      <StaggerItem>
        <Card className="p-6">
          <h2 className="text-base font-semibold">Appearance</h2>
          <p className="mt-0.5 text-sm text-muted">Choose a theme, or follow your system setting.</p>
          <ThemeSelector className="mt-4 max-w-sm" />
        </Card>
      </StaggerItem>
      <StaggerItem>
        <Card className="p-6">
          <h2 className="text-base font-semibold">Account</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Name</dt><dd className="mt-0.5 font-medium">{user?.full_name}</dd></div>
            <div><dt className="text-muted">Email</dt><dd className="mt-0.5 font-medium">{user?.email}</dd></div>
          </dl>
        </Card>
      </StaggerItem>
    </Stagger>
  );
}