"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { designsApi } from "@/lib/api/designs";
import { presentationsApi } from "@/lib/api/presentations";
import { projectsApi } from "@/lib/api/projects";
import type { DesignDocument, Presentation, Project } from "@/types/api";
import { cn } from "@/lib/utils";

function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-background" aria-busy aria-label="Loading editor">
      <div className="flex h-14 items-center gap-3 border-b border-border bg-surface px-3"><Skeleton className="h-8 w-8" /><Skeleton className="h-8 w-48" /></div>
      <div className="flex flex-1">
        <div className="flex w-14 flex-col items-center gap-2 border-r border-border bg-surface py-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-10" />)}</div>
        <div className="flex flex-1 items-center justify-center bg-workspace"><Skeleton className="aspect-square h-[60%] rounded-md" /></div>
        <div className="hidden w-72 border-l border-border bg-surface p-4 lg:block"><Skeleton className="mb-3 h-5 w-24" /><Skeleton className="h-24 w-full" /></div>
      </div>
    </div>
  );
}

// Fabric.js touches `window`, so the editor chunk is client-only.
const EditorShell = dynamic(() => import("./editor-shell").then((m) => m.EditorShell), { ssr: false, loading: () => <EditorSkeleton /> });

// Presentations edit many slides on the same engine; their shell lives in the presentation feature.
const PresentationShell = dynamic(() => import("@/features/presentation/presentation-shell").then((m) => m.PresentationShell), { ssr: false, loading: () => <EditorSkeleton /> });

type State =
  | { status: "loading" }
  | { status: "error"; message: string; notFound: boolean }
  | { status: "ready"; kind: "design"; project: Project; doc: DesignDocument }
  | { status: "ready"; kind: "deck"; project: Project; deck: Presentation };

/** Loads the project and its design document (created on first open) before mounting the editor. */
export function EditorApp({ projectId }: { projectId: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const c = new AbortController();
    setState({ status: "loading" });
    // The project type decides which document to open: a slide deck or a single canvas.
    projectsApi.get(projectId, c.signal)
      .then(async (project): Promise<State> =>
        project.project_type === "presentation"
          ? { status: "ready", kind: "deck", project, deck: await presentationsApi.get(projectId, c.signal) }
          : { status: "ready", kind: "design", project, doc: await designsApi.get(projectId, c.signal) })
      .then((ready) => setState(ready))
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        const status = err instanceof ApiError ? err.status : undefined;
        setState({ status: "error", notFound: status === 404 || status === 403, message: err instanceof ApiError ? err.message : "Something went wrong" });
      });
    return () => c.abort();
  }, [projectId, attempt]);

  if (state.status === "loading") return <EditorSkeleton />;
  if (state.status === "error") {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <EmptyState
          className="max-w-md"
          icon={<TriangleAlert className="h-6 w-6" strokeWidth={1.75} />}
          title={state.notFound ? "Design not found" : "Couldn't open this design"}
          description={state.notFound ? "It may have been deleted, or you don't have access to its workspace." : state.message}
          action={
            <div className="flex gap-2">
              {!state.notFound && <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
              <Link href="/designs" className={cn(buttonVariants())}>Back to designs</Link>
            </div>
          }
        />
      </div>
    );
  }
  if (state.kind === "deck") return <PresentationShell key={state.project.id} project={state.project} deck={state.deck} />;
  return <EditorShell key={state.project.id} project={state.project} doc={state.doc} />;
}