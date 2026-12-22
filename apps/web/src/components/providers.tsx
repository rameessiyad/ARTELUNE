"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { ToastProvider } from "@/components/ui/toast";
import { AppearanceProvider, useAppearance } from "@/features/appearance/appearance-context";
import { AuthProvider } from "@/features/auth/auth-context";

/** Motion follows the OS reduced-motion setting unless the user forces it off in Appearance settings. */
function Motion({ children }: { children: React.ReactNode }) {
  const { appearance } = useAppearance();
  return <MotionConfig reducedMotion={appearance.motion === "reduced" ? "always" : "user"}>{children}</MotionConfig>;
}

/** Global client providers. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false} storageKey="prismora-theme">
      <AppearanceProvider>
        <Motion>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </Motion>
      </AppearanceProvider>
    </ThemeProvider>
  );
}
