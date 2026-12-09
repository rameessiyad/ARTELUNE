import type { Metadata } from "next";
import { Images } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Assets" };

export default function Page() {
  return (
    <>
      <PageHeader title="Assets" description="Upload and organize images, icons and fonts." />
      <EmptyState icon={<Images className="h-6 w-6" strokeWidth={1.75} />} title="No assets yet" description="Your uploaded images, icons and media will live here. Uploads arrive in a later phase." />
    </>
  );
}
