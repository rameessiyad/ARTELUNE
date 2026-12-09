"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useHealth } from "@/hooks/use-health";
import { cn } from "@/lib/utils";

export function BackendStatusCard() {
  const { state, retry } = useHealth();

  const tone = state.status === "success" ? "bg-accent" : state.status === "error" ? "bg-danger" : "bg-secondary animate-pulse";
  const label = state.status === "success" ? "API connected" : state.status === "error" ? "API unreachable" : "Checking API…";

  return (
    <Card className="flex h-full flex-col justify-between p-5" aria-live="polite">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">System status</p>
        <Button variant="ghost" size="sm" icon aria-label="Re-check API status" onClick={retry} disabled={state.status === "loading"} className="-mr-2 -mt-1 h-7 w-7">
          <RefreshCw className={cn("h-3.5 w-3.5", state.status === "loading" && "animate-spin")} />
        </Button>
      </div>
      <div className="mt-3">
        {state.status === "loading" ? (
          <>
            <Skeleton className="h-7 w-32" />
            <Skeleton className="mt-2 h-3.5 w-24" />
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 text-lg font-semibold">
              <span className={cn("h-2.5 w-2.5 rounded-full", tone)} />
              {label}
            </p>
            <p className="mt-1 truncate text-xs text-muted">
              {state.status === "success" ? `${state.data.service} v${state.data.version} · ${state.data.environment}` : state.message}
            </p>
          </>
        )}
      </div>
    </Card>
  );
}
