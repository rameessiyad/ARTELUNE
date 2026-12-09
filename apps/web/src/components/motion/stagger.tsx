"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { fadeUp, staggerContainer } from "@/lib/motion";

type StaggerProps = HTMLMotionProps<"div"> & { stagger?: number; delay?: number };

export function Stagger({ stagger, delay, ...props }: StaggerProps) {
  return <motion.div variants={staggerContainer(stagger, delay)} initial="hidden" animate="show" {...props} />;
}

export function StaggerItem(props: HTMLMotionProps<"div">) {
  return <motion.div variants={fadeUp} {...props} />;
}
