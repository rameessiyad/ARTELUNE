"use client";

import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import { PROJECT_TYPES } from "@/config/project-types";
import { useProjectActions } from "@/features/projects/projects-context";

/** Each format gets its own hue so the dashboard isn't a wall of one colour. */
const TONES = [
  "from-violet-500 to-indigo-500",
  "from-orange-500 to-rose-500",
  "from-emerald-500 to-teal-500",
  "from-sky-500 to-cyan-500",
  "from-fuchsia-500 to-pink-500",
];

export function QuickCreate() {
  const { createProject } = useProjectActions();
  return (
    <section>
      <SectionHeader title="Start creating" description="Choose a format to open a fresh canvas." />
      <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {PROJECT_TYPES.map((t, i) => (
          <StaggerItem key={t.value}>
            <Card interactive onClick={() => createProject(t.value)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); createProject(t.value); } }}
              className="group flex flex-col gap-3 p-4">
              <span className={`flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-card transition-transform duration-200 group-hover:scale-110 ${TONES[i % TONES.length]}`}>
                <t.icon className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{t.label}</span>
                <span className="block truncate text-xs text-muted">{t.size}</span>
              </span>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
