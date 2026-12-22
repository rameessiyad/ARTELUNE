"use client";

import { motion } from "framer-motion";
import { LayoutTemplate, Plus } from "lucide-react";
import Link from "next/link";
import { DesignThumbnail } from "@/components/ui/design-thumbnail";
import { useAuth } from "@/features/auth/auth-context";
import { useProjectActions } from "@/features/projects/projects-context";
import { transitions } from "@/lib/motion";

const greeting = (hour: number) => (hour < 5 ? "Working late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

const cta = "inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-medium transition-[background-color,transform] active:scale-[0.97]";

/** Dashboard banner. Always a deep surface lit by the user's gradient preset, so it reads well in either theme. */
export function WelcomeHero() {
  const { user } = useAuth();
  const { createProject } = useProjectActions();
  const first = user?.full_name.split(" ")[0] ?? "";

  return (
    <section className="hero-surface relative overflow-hidden rounded-xl border border-white/10 p-6 text-white shadow-hover sm:p-9">
      <div className="relative z-10 max-w-xl">
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={transitions.slow} className="text-sm font-medium text-white/70">
          {greeting(new Date().getHours())}, {first}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...transitions.slow, delay: 0.06 }} className="font-display mt-2 text-3xl font-semibold leading-[1.1] sm:text-[2.6rem]">
          What will you <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(100deg, #fff 10%, color-mix(in srgb, var(--g2) 55%, #fff) 60%, color-mix(in srgb, var(--g1) 45%, #fff))" }}>create</span> today?
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...transitions.slow, delay: 0.12 }} className="mt-3 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">
          Pick up where you left off, start from a template, or open a blank canvas.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...transitions.slow, delay: 0.18 }} className="mt-7 flex flex-wrap gap-3">
          <button onClick={() => createProject()} className={`${cta} bg-white text-[#0c1022] shadow-pop hover:bg-white/90`}><Plus className="h-4 w-4" /> Create new design</button>
          <Link href="/templates" className={`${cta} border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/20`}><LayoutTemplate className="h-4 w-4" /> Browse templates</Link>
        </motion.div>
      </div>

      <div aria-hidden className="pointer-events-none absolute -right-4 top-1/2 hidden h-64 w-[380px] -translate-y-1/2 lg:block">
        <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} className="absolute left-2 top-2 h-36 w-48 -rotate-6 overflow-hidden rounded-lg border border-white/20 shadow-pop">
          <DesignThumbnail variant="poster" colors={["#7565F5", "#35BDEB", "#26C99A"]} />
        </motion.div>
        <motion.div animate={{ y: [0, 9, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 0.6 }} className="absolute bottom-2 right-0 h-36 w-48 rotate-3 overflow-hidden rounded-lg border border-white/20 shadow-pop">
          <DesignThumbnail variant="social" colors={["#26C99A", "#E6F7FD", "#7565F5"]} />
        </motion.div>
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 1.2 }} className="absolute right-20 top-0 h-24 w-32 rotate-12 overflow-hidden rounded-lg border border-white/20 shadow-pop">
          <DesignThumbnail variant="deck" colors={["#F59E0B", "#EF4444", "#11152B"]} />
        </motion.div>
      </div>
    </section>
  );
}
