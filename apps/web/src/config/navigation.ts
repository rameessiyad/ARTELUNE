import { FolderOpen, Images, LayoutGrid, LayoutTemplate, Palette, Settings, Sparkles, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Route exists but the feature is not built yet; shown with a "Soon" tag. */
  soon?: boolean;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    items: [{ label: "Overview", href: "/", icon: LayoutGrid }],
  },
  {
    label: "Create",
    items: [
      { label: "My Designs", href: "/designs", icon: FolderOpen },
      { label: "Templates", href: "/templates", icon: LayoutTemplate },
      { label: "AI Studio", href: "/ai-studio", icon: Sparkles, soon: true },
    ],
  },
  {
    label: "Library",
    items: [
      { label: "Assets", href: "/assets", icon: Images },
      { label: "Brand Kit", href: "/brand-kit", icon: Palette, soon: true },
    ],
  },
];

export const secondaryNav: NavItem[] = [{ label: "Settings", href: "/settings", icon: Settings }];
