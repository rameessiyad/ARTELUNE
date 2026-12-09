"use client";

import { motion } from "framer-motion";
import { transitions } from "@/lib/motion";

/** Re-mounts on every navigation, giving each page a smooth entrance. */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={transitions.base}>
      {children}
    </motion.div>
  );
}
