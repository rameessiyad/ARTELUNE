"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { DesignThumbnail } from "@/components/ui/design-thumbnail";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { transitions } from "@/lib/motion";

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/login" aria-label="ARTELUNE"><Logo /></Link>
          <ThemeSelector compact className="w-56" />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={transitions.slow}>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
            <div className="mt-7">{children}</div>
            <p className="mt-6 text-center text-sm text-muted">{footer}</p>
          </motion.div>
        </div>
      </div>

      {/* Brand panel: desktop only, intentionally quiet. */}
      <aside className="relative hidden overflow-hidden border-l border-border bg-surface lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-soft blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-secondary-soft blur-3xl" />
        <div className="relative">
          <p className="text-3xl font-semibold leading-tight tracking-tight">Create without<br />limits.</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">One workspace for your designs, templates and brand — organized, searchable and always in sync.</p>
          <div aria-hidden className="mt-10 grid max-w-md grid-cols-2 gap-4">
            <div className="aspect-[4/3] -rotate-2 overflow-hidden rounded-lg border border-border shadow-hover"><DesignThumbnail variant="poster" colors={["#7565F5", "#35BDEB", "#26C99A"]} /></div>
            <div className="mt-6 aspect-[4/3] rotate-2 overflow-hidden rounded-lg border border-border shadow-hover"><DesignThumbnail variant="deck" colors={["#35BDEB", "#26C99A", "#11152B"]} /></div>
          </div>
        </div>
      </aside>
    </div>
  );
}