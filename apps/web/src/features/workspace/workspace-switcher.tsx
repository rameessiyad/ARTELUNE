"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { Dropdown } from "@/components/ui/dropdown";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useWorkspace } from "./workspace-context";

export function WorkspaceSwitcher() {
  const { status, workspaces, current, selectWorkspace } = useWorkspace();
  if (status === "loading") return <Skeleton className="h-9 w-36" />;
  if (!current) return null;

  return (
    <Dropdown
      align="left"
      className="w-64"
      renderTrigger={({ toggle, open }) => (
        <button onClick={toggle} aria-expanded={open} aria-label="Switch workspace" className="flex h-9 max-w-[200px] items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-sm font-medium transition-colors hover:bg-hover">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary text-[10px] font-semibold text-primary-foreground">{current.name[0]?.toUpperCase()}</span>
          <span className="hidden truncate sm:block">{current.name}</span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted" />
        </button>
      )}
    >
      {(close) => (
        <>
          <p className="px-3 pb-1 pt-1.5 text-xs font-medium uppercase tracking-wide text-muted">Workspaces</p>
          {workspaces.map((w) => (
            <button key={w.id} onClick={() => { selectWorkspace(w.id); close(); }} className={cn("flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-hover", w.id === current.id && "bg-primary-soft")}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-primary text-xs font-semibold text-primary-foreground">{w.name[0]?.toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{w.name}</span>
                <span className="block text-xs capitalize text-muted">{w.role}</span>
              </span>
              {w.id === current.id && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </>
      )}
    </Dropdown>
  );
}