"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { buttonMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,background-color,border-color,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "btn-primary bg-primary text-primary-foreground shadow-card",
        secondary: "border border-border bg-surface text-foreground shadow-card hover:border-primary/40 hover:bg-hover",
        ghost: "text-muted hover:bg-hover hover:text-foreground",
        danger: "bg-danger text-dark shadow-card hover:brightness-110",
      },
      size: { sm: "h-8 px-3", md: "h-9 px-4", lg: "h-10 px-5" },
      icon: { true: "w-9 px-0", false: "" },
    },
    defaultVariants: { variant: "primary", size: "md", icon: false },
  },
);

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children">, VariantProps<typeof buttonVariants> {
  children?: React.ReactNode;
  loading?: boolean;
}

export function Button({ className, variant, size, icon, loading, disabled, children, ...props }: ButtonProps) {
  return (
    <motion.button
      {...(disabled || loading ? {} : buttonMotion)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, icon }), className)}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />}
      {children}
    </motion.button>
  );
}