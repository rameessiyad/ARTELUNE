"use client";

import { ChevronDown, LogOut, Menu, Plus, Search, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { useAuth } from "@/features/auth/auth-context";
import { useProjectActions } from "@/features/projects/projects-context";
import { WorkspaceSwitcher } from "@/features/workspace/workspace-switcher";
import { initials } from "@/lib/format";

const menuItem = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover";

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user, logout } = useAuth();
  const { createProject } = useProjectActions();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" jumps to search (unless you're already typing somewhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || (t && (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Global search: opens My Designs filtered by the query. */
  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/designs?q=${encodeURIComponent(q)}`);
  }

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 sm:px-6">
      <Button variant="ghost" icon aria-label="Open menu" className="lg:hidden" onClick={onOpenMenu}>
        <Menu className="h-5 w-5" />
      </Button>

      <WorkspaceSwitcher />

      <form role="search" onSubmit={search} className="relative ml-1 hidden max-w-md flex-1 md:block"><label className="block">
        <span className="sr-only">Search</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={searchRef}
          type="search"
          value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your designs…"
          className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-muted/80 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      <kbd aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-background px-1.5 text-[10px] font-medium text-muted lg:block">/</kbd>
      </label></form>

      <div className="ml-auto flex items-center gap-2">
        <Dropdown
          className="w-64"
          renderTrigger={({ toggle, open }) => (
            <button onClick={toggle} aria-expanded={open} aria-label="User menu" className="flex items-center gap-2 rounded-md p-1 pr-2 transition-colors hover:bg-hover">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-2 text-xs font-semibold text-primary-foreground">{initials(user?.full_name ?? "")}</span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-muted sm:block" />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="border-b border-border px-3 pb-2.5 pt-2">
                <p className="truncate text-sm font-semibold">{user?.full_name}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
              <div className="border-b border-border px-1.5 py-2.5">
                <p className="mb-1.5 px-1.5 text-xs font-medium text-muted">Appearance</p>
                <ThemeSelector compact />
              </div>
              <div className="pt-1.5">
                <Link href="/settings" onClick={close} className={menuItem}><Settings className="h-4 w-4 text-muted" /> Settings</Link>
                <button onClick={signOut} className={menuItem}><LogOut className="h-4 w-4 text-muted" /> Sign out</button>
              </div>
            </>
          )}
        </Dropdown>

        <Button onClick={() => createProject()} className="ml-1 lg:hidden">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Create New Design</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>
    </header>
  );
}