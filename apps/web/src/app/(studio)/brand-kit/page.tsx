import type { Metadata } from "next";
import { Palette } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Brand Kit" };

export default function Page() {
  return (
    <>
      <PageHeader title="Brand Kit" description="Keep colors, fonts and logos consistent." />
      <EmptyState icon={<Palette className="h-6 w-6" strokeWidth={1.75} />} title="Your brand kit is empty" description="Save brand colors, typography and logos so every design stays on-brand. Coming in a later phase." />
    </>
  );
}
