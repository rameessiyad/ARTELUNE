"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { transitions } from "@/lib/motion";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transitions.slow}
      className={cn(
        "flex flex-col items-center rounded-lg border border-dashed border-border bg-surface/60 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="relative mb-5">
        <div className="absolute -left-3 -top-2 h-6 w-6 rotate-12 rounded-md bg-secondary-soft" />
        <div className="absolute -bottom-2 -right-3 h-5 w-5 -rotate-12 rounded-full bg-accent-soft" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-lg bg-primary-soft text-primary">
          {icon}
        </div>
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
