import { Hexagon, PanelTop, Presentation, RectangleVertical, Share2, type LucideIcon } from "lucide-react";
import type { ThumbnailVariant } from "@/components/ui/design-thumbnail";
import type { ProjectType } from "@/types/api";

export interface ProjectTypeMeta {
  value: ProjectType;
  label: string;
  size: string;
  icon: LucideIcon;
  variant: ThumbnailVariant;
}

export const PROJECT_TYPES: ProjectTypeMeta[] = [
  { value: "social_media", label: "Social Media", size: "1080 × 1080", icon: Share2, variant: "social" },
  { value: "presentation", label: "Presentation", size: "1920 × 1080", icon: Presentation, variant: "deck" },
  { value: "logo", label: "Logo", size: "1000 × 1000", icon: Hexagon, variant: "logo" },
  { value: "poster", label: "Poster", size: "18 × 24 in", icon: RectangleVertical, variant: "poster" },
  { value: "custom", label: "Custom Design", size: "Any size", icon: PanelTop, variant: "banner" },
];

export const projectTypeMeta = (value: ProjectType) => PROJECT_TYPES.find((t) => t.value === value) ?? PROJECT_TYPES[PROJECT_TYPES.length - 1]!;