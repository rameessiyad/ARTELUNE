"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Template } from "@/types/design";
import { TemplateCard } from "./template-card";

/** Category-filterable template grid. Pass `limit` to show a preview subset. */
export function TemplateGrid({ templates, limit }: { templates: Template[]; limit?: number }) {
  const [filter, setFilter] = useState("All");
  const categories = useMemo(() => ["All", ...Array.from(new Set(templates.map((t) => t.category)))], [templates]);
  const visible = templates.filter((t) => filter === "All" || t.category === filter).slice(0, limit);

  return (
    <div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Template categories">
        {categories.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={filter === c}
            onClick={() => setFilter(c)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              filter === c ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted hover:text-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <motion.div layout className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visible.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={transitions.base}>
              <TemplateCard template={t} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
