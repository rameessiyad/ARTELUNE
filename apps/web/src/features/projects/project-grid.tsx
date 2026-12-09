"use client";

import { AnimatePresence, motion } from "framer-motion";
import { transitions } from "@/lib/motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project } from "@/types/api";
import { ProjectCard } from "./project-card";

const gridClass = "grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4";

export function ProjectGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={gridClass} aria-busy aria-label="Loading projects">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-lg border border-border bg-surface">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-2 p-3.5"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>
        </div>
      ))}
    </div>
  );
}

/** Animated grid: cards stagger in on first paint and animate out when removed or filtered away. */
export function ProjectGrid({ projects }: { projects: Project[] }) {
  return (
    <motion.div layout className={gridClass}>
      <AnimatePresence mode="popLayout" initial>
        {projects.map((p, i) => (
          <motion.div
            key={p.id}
            layout
            className="relative hover:z-20 focus-within:z-20"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { ...transitions.slow, delay: Math.min(i, 8) * 0.04 } }}
            exit={{ opacity: 0, scale: 0.96, transition: transitions.fast }}
          >
            <ProjectCard project={p} />
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  );
}