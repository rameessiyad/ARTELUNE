import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { templates } from "@/data/sample";
import { TemplateGrid } from "@/features/templates/template-grid";

export const metadata: Metadata = { title: "Templates" };

export default function TemplatesPage() {
  return (
    <>
      <PageHeader title="Templates" description="Start faster with ready-made layouts." />
      <TemplateGrid templates={templates} />
    </>
  );
}
