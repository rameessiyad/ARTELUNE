import Link from "next/link";
import { SectionHeader } from "@/components/ui/section-header";
import { templates } from "@/data/sample";
import { TemplateGrid } from "./template-grid";

export function TemplateDiscovery() {
  return (
    <section>
      <SectionHeader
        title="Discover templates"
        description="Professionally structured starting points."
        action={<Link href="/templates" className="text-sm font-medium text-primary hover:underline">Browse all</Link>}
      />
      <TemplateGrid templates={templates} limit={3} />
    </section>
  );
}
