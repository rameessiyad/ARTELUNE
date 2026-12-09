"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { ToastProvider } from "@/components/ui/toast";
import { AuthProvider } from "@/features/auth/auth-context";

/** Global client providers. Motion respects the user's reduced-motion preference. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false} storageKey="prismora-theme">
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}