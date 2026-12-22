"use client";

import { Brush, FileUser, Presentation, Sparkles, Megaphone, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { SectionHeader } from "@/components/ui/section-header";
import { useProjectActions } from "@/features/projects/projects-context";
import { cn } from "@/lib/utils";

interface Studio {
  name: string;
  blurb: string;
  icon: LucideIcon;
  tone: string;
  /** Present only for studios that exist today. */
  action?: "design" | "ai";
}

const STUDIOS: Studio[] = [
  { name: "Graphic Design", blurb: "Posts, posters, logos and more.", icon: Brush, tone: "from-violet-500 to-indigo-500", action: "design" },
  { name: "Presentations", blurb: "Multi-slide decks with transitions.", icon: Presentation, tone: "from-orange-500 to-rose-500" },
  { name: "CV & Resume", blurb: "Polished resumes with live preview.", icon: FileUser, tone: "from-emerald-500 to-teal-500" },
  { name: "Marketing & Brand", blurb: "Brand kits and campaign creatives.", icon: Megaphone, tone: "from-sky-500 to-cyan-500" },
  { name: "AI Creative", blurb: "Generate and enhance with AI.", icon: Sparkles, tone: "from-fuchsia-500 to-pink-500", action: "ai" },
];

const shell = "relative flex h-full flex-col gap-3 overflow-hidden rounded-lg border p-4";

function Body({ s }: { s: Studio }) {
  const live = s.action === "design";
  return (
    <>
      <span className={cn("flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br text-white", s.tone, !live && "opacity-70")}><s.icon className="h-[18px] w-[18px]" /></span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-sm font-semibold">{s.name}{!live && <span className="rounded-full bg-hover px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">Soon</span>}</span>
        <span className="mt-0.5 block text-xs text-muted">{s.blurb}</span>
      </span>
    </>
  );
}

/** Creative studios. Only ones that exist are interactive; the rest are labelled "Soon" and are not clickable. */
export function StudiosRow() {
  const { createProject } = useProjectActions();
  return (
    <section>
      <SectionHeader title="Creative studios" description="One platform, a studio for every kind of work." />
      <Stagger className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 lg:grid-cols-5">
        {STUDIOS.map((s) => (
          <StaggerItem key={s.name} className="h-full">
            {s.action === "design" ? (
              <button onClick={() => createProject()} className={cn(shell, "w-full border-border bg-surface text-left shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-hover")}><Body s={s} /></button>
            ) : s.action === "ai" ? (
              <Link href="/ai-studio" className={cn(shell, "border-border bg-surface shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-hover")}><Body s={s} /></Link>
            ) : (
              <div aria-disabled className={cn(shell, "border-dashed border-border bg-surface/50")}><Body s={s} /></div>
            )}
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
