"use client";

import { LayoutTemplate, Plus } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DesignThumbnail } from "@/components/ui/design-thumbnail";
import { useAuth } from "@/features/auth/auth-context";
import { useProjectActions } from "@/features/projects/projects-context";
import { cn } from "@/lib/utils";

export function WelcomeHero() {
  const { user } = useAuth();
  const { createProject } = useProjectActions();
  return (
    <Card className="hairline-gradient relative overflow-hidden p-6 sm:p-8">
      <div className="relative z-10 max-w-lg">
        <p className="text-sm font-medium text-primary">Create without limits.</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {user?.full_name.split(" ")[0]}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Pick up where you left off, or start something new from a blank canvas or a template.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => createProject()}><Plus className="h-4 w-4" /> Create New Design</Button>
          <Link href="/templates" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
            <LayoutTemplate className="h-4 w-4" /> Browse templates
          </Link>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-6 top-1/2 hidden w-[360px] -translate-y-1/2 md:block">
        <div className="absolute right-40 top-0 h-36 w-48 -rotate-6 overflow-hidden rounded-lg border border-border shadow-hover">
          <DesignThumbnail variant="poster" colors={["#7565F5", "#35BDEB", "#26C99A"]} />
        </div>
        <div className="relative ml-auto mt-10 h-36 w-48 rotate-3 overflow-hidden rounded-lg border border-border shadow-hover">
          <DesignThumbnail variant="social" colors={["#26C99A", "#E6F7FD", "#7565F5"]} />
        </div>
      </div>
    </Card>
  );
}