import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "AI Studio" };

export default function Page() {
  return (
    <>
      <PageHeader title="AI Studio" description="Generate images, logos and graphics." />
      <EmptyState icon={<Sparkles className="h-6 w-6" strokeWidth={1.75} />} title="AI tools are not connected yet" description="AI generation is planned for a future phase. No AI models are integrated in this version." />
    </>
  );
}
