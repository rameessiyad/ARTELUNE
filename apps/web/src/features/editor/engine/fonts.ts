/** Curated font catalogue + loader. To add Google Fonts support later, extend FONTS or swap `loadFont`. */
export interface FontDef {
  family: string;
  category: "sans" | "serif" | "display" | "mono";
  /** Needs a network stylesheet (false for system fonts). */
  remote: boolean;
}

export const FONTS: FontDef[] = [
  { family: "Inter", category: "sans", remote: true },
  { family: "Poppins", category: "sans", remote: true },
  { family: "Montserrat", category: "sans", remote: true },
  { family: "Space Grotesk", category: "sans", remote: true },
  { family: "Playfair Display", category: "serif", remote: true },
  { family: "Lora", category: "serif", remote: true },
  { family: "Roboto Slab", category: "serif", remote: true },
  { family: "Oswald", category: "display", remote: true },
  { family: "Bebas Neue", category: "display", remote: true },
  { family: "Arial", category: "sans", remote: false },
  { family: "Georgia", category: "serif", remote: false },
  { family: "Courier New", category: "mono", remote: false },
];

const FONT_TIMEOUT_MS = 3000;
const loaded = new Map<string, Promise<void>>();

export function loadFont(family: string): Promise<void> {
  const def = FONTS.find((f) => f.family === family);
  if (typeof document === "undefined" || !def?.remote) return Promise.resolve();
  let p = loaded.get(family);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:ital,wght@0,400;0,700;1,400;1,700&display=swap`;
      link.onload = () => {
        // Force the actual font files to download so canvas text measures correctly.
        Promise.all([`400 16px "${family}"`, `700 16px "${family}"`, `italic 400 16px "${family}"`].map((f) => document.fonts.load(f)))
          .catch(() => undefined)
          .finally(resolve);
      };
      link.onerror = () => resolve(); // offline: fall back to the next font in the stack
      document.head.appendChild(link);
    });
    loaded.set(family, p);
  }
  // Never let a slow/blocked font CDN stall the editor: give up waiting after a few seconds.
  return Promise.race([p, new Promise<void>((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS))]);
}

export const loadFonts = (families: string[]) => Promise.all(families.map(loadFont)).then(() => undefined);
export const fontStack = (family: string) => family;