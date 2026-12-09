import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SettingsContent } from "@/features/settings/settings-content";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Manage your workspace and preferences." />
      <SettingsContent />
    </>
  );
}