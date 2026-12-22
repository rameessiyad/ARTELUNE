import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ProjectsView } from "@/features/projects/projects-view";

export const metadata: Metadata = { title: "My Designs" };

export default function DesignsPage() {
  return (
    <>
      <PageHeader title="My Designs" description="Everything you've created in this workspace." />
      <Suspense fallback={null}><ProjectsView /></Suspense>
    </>
  );
}