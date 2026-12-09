import { FolderOpen, Images, LayoutGrid, LayoutTemplate, Palette, Settings, Sparkles, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const primaryNav: NavItem[] = [
  { label: "Overview", href: "/", icon: LayoutGrid },
  { label: "My Designs", href: "/designs", icon: FolderOpen },
  { label: "Templates", href: "/templates", icon: LayoutTemplate },
  { label: "Assets", href: "/assets", icon: Images },
  { label: "Brand Kit", href: "/brand-kit", icon: Palette },
  { label: "AI Studio", href: "/ai-studio", icon: Sparkles },
];

export const secondaryNav: NavItem[] = [{ label: "Settings", href: "/settings", icon: Settings }];
