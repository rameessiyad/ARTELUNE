import type { Transition, Variants } from "framer-motion";

/** Shared motion tokens so every animation in the app feels consistent. */
export const ease = [0.22, 1, 0.36, 1] as const;

export const transitions = {
  fast: { duration: 0.15, ease } satisfies Transition,
  base: { duration: 0.25, ease } satisfies Transition,
  slow: { duration: 0.4, ease } satisfies Transition,
};

export const staggerContainer = (stagger = 0.06, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: transitions.slow },
};

export const popover: Variants = {
  hidden: { opacity: 0, y: -4, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: transitions.fast },
  exit: { opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1 } },
};

/** Shared press/hover feedback for every button-like control. */
export const buttonMotion = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.96 },
  transition: { duration: 0.12, ease },
} as const;
