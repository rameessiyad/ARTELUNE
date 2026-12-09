"use client";

import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import { PROJECT_TYPES } from "@/config/project-types";
import { useProjectActions } from "@/features/projects/projects-context";

export function CategoryGrid() {
  const { createProject } = useProjectActions();
  return (
    <section>
      <SectionHeader title="Start with a format" description="Quick access to the most popular design types." />
      <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {PROJECT_TYPES.map((t) => (
          <StaggerItem key={t.value}>
            <Card interactive onClick={() => createProject(t.value)} className="flex items-center gap-3 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary"><t.icon className="h-4 w-4" /></span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{t.label}</span>
                <span className="block truncate text-xs text-muted">{t.size}</span>
              </span>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}