"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLMotionProps<"div"> {
  interactive?: boolean;
}

/** Surface container. `interactive` adds a subtle lift on hover. */
export function Card({ className, interactive, ...props }: CardProps) {
  return (
    <motion.div
      whileHover={interactive ? { y: -3 } : undefined}
      transition={{ duration: 0.2 }}
      className={cn(
        "rounded-lg border border-border bg-surface shadow-card",
        interactive && "cursor-pointer transition-shadow hover:shadow-hover",
        className,
      )}
      {...props}
    />
  );
}
