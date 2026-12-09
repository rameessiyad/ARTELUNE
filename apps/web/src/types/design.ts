import type { ThumbnailVariant } from "@/components/ui/design-thumbnail";

export interface Template {
  id: string;
  title: string;
  category: string;
  size: string;
  variant: ThumbnailVariant;
  colors: [string, string, string];
}