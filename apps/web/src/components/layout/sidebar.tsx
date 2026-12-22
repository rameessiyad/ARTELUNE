"use client";

import { AnimatePresence, motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen, Plus, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { navGroups, secondaryNav, type NavItem } from "@/config/navigation";
import { useProjectActions } from "@/features/projects/projects-context";
import { useHealth } from "@/hooks/use-health";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
        active ? "text-foreground" : "text-muted hover:bg-hover hover:text-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      {active && (
        <>
          <motion.span layoutId="nav-active" transition={transitions.base} className="absolute inset-0 rounded-md bg-gradient-to-r from-primary-soft to-transparent" />
          <motion.span layoutId="nav-indicator" transition={transitions.base} className="glow-dot absolute -left-3 top-2.5 h-5 w-[3px] rounded-r-full bg-selected" />
        </>
      )}
      <Icon className={cn("relative h-[18px] w-[18px] shrink-0 transition-colors", active ? "text-primary" : "group-hover:text-primary")} strokeWidth={active ? 2.1 : 1.8} />
      {!collapsed && <span className="relative truncate">{item.label}</span>}
      {!collapsed && item.soon && <span className="relative ml-auto rounded-full bg-hover px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">Soon</span>}
    </Link>
  );
}

/** Primary call to action: opens the new-design dialog. */
function CreateButton({ collapsed, onDone }: { collapsed: boolean; onDone?: () => void }) {
  const { createProject } = useProjectActions();
  return (
    <Button onClick={() => { onDone?.(); createProject(); }} aria-label="Create new design" icon={collapsed} size="lg" className={cn(!collapsed && "w-full")}>
      <Plus className="h-4 w-4" />{!collapsed && " New design"}
    </Button>
  );
}

/** Compact API health indicator (moved here from the dashboard). */
function ApiStatus() {
  const { state } = useHealth();
  const ok = state.status === "success";
  const bad = state.status === "error";
  return (
    <p className="mb-2 flex items-center gap-2 px-3 text-xs text-muted" aria-live="polite">
      <span className={cn("h-2 w-2 rounded-full", ok ? "bg-accent" : bad ? "bg-danger" : "animate-pulse bg-secondary")} />
      {ok ? "All systems normal" : bad ? "API unreachable" : "Checking connection…"}
    </p>
  );
}

function SidebarContent({ collapsed, onNavigate, onToggle, onClose }: { collapsed: boolean; onNavigate?: () => void; onToggle?: () => void; onClose?: () => void }) {
  return (
    <div className="sidebar-glow flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "justify-between px-5")}>
        <Logo showText={!collapsed} />
        {onClose && (
          <Button variant="ghost" size="sm" icon aria-label="Close menu" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className={cn("shrink-0 px-3 pt-4", collapsed && "flex justify-center")}>
        <CreateButton collapsed={collapsed} onDone={onNavigate} />
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3" aria-label="Main">
        {navGroups.map((group, i) => (
          <div key={group.label ?? i} className={cn(i > 0 && "mt-3")}>
            {group.label && (collapsed ? <div className="mx-3 mb-2 h-px bg-border" /> : <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/80">{group.label}</p>)}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />)}
            </div>
          </div>
        ))}
        <div className="my-3 h-px bg-border" />
        {secondaryNav.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className={cn("shrink-0 border-t border-border p-3", collapsed && "flex justify-center")}>
        {!collapsed && <ApiStatus />}
        {onToggle && (
          <Button variant="ghost" size={collapsed ? "md" : "sm"} icon={collapsed} onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={cn(!collapsed && "w-full justify-start px-3")}>
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <><PanelLeftClose className="h-[18px] w-[18px]" /> Collapse</>}
          </Button>
        )}
      </div>
    </div>
  );
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 248 }}
        transition={transitions.base}
        className="sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-border bg-sidebar lg:block"
      >
        <SidebarContent collapsed={collapsed} onToggle={onToggleCollapsed} />
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-scrim backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCloseMobile} />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={transitions.base}
              className="absolute inset-y-0 left-0 w-[260px] bg-sidebar shadow-pop"
            >
              <SidebarContent collapsed={false} onNavigate={onCloseMobile} onClose={onCloseMobile} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
