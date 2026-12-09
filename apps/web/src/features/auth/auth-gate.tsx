"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useAuth } from "./auth-context";

function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy aria-label="Loading">
      <LogoMark className="h-10 w-10 animate-pulse" />
    </div>
  );
}

/** Client-side route guard. Real authorization is always enforced by the API. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  useEffect(() => { if (status === "unauthenticated") router.replace("/login"); }, [status, router]);
  return status === "authenticated" ? <>{children}</> : <FullScreenLoader />;
}

/** For login/register: bounce already-signed-in users to the dashboard. */
export function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  useEffect(() => { if (status === "authenticated") router.replace("/"); }, [status, router]);
  return status === "unauthenticated" ? <>{children}</> : <FullScreenLoader />;
}