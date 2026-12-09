import type { Template } from "@/types/design";

/** Sample template catalogue. Replace with an API call once template endpoints exist. */
export const templates: Template[] = [
  { id: "t1", title: "Minimal Product Showcase", category: "Social Post", size: "1080 × 1080", variant: "social", colors: ["#26C99A", "#E4F8F1", "#7565F5"] },
  { id: "t2", title: "Event Announcement", category: "Poster", size: "18 × 24 in", variant: "poster", colors: ["#7565F5", "#35BDEB", "#26C99A"] },
  { id: "t3", title: "Startup Pitch Deck", category: "Presentation", size: "1920 × 1080", variant: "deck", colors: ["#7565F5", "#35BDEB", "#11152B"] },
  { id: "t4", title: "Wave Web Banner", category: "Banner", size: "1200 × 628", variant: "banner", colors: ["#11152B", "#7565F5", "#35BDEB"] },
  { id: "t5", title: "Geometric Wordmark", category: "Logo", size: "1000 × 1000", variant: "logo", colors: ["#35BDEB", "#7565F5", "#11152B"] },
  { id: "t6", title: "Modern Business Card", category: "Print", size: "3.5 × 2 in", variant: "card", colors: ["#7565F5", "#35BDEB", "#59647B"] },
];