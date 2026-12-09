/** Pure helpers for layer ordering. The panel lists top-first; Fabric stores bottom-first. */
export interface LayerItem {
  id: string;
  name: string;
  type: string;
  visible: boolean;
  locked: boolean;
}

/** Converts the panel's top-first id order into Fabric's bottom-first order. Returns null if the sets differ. */
export function toStackOrder(currentBottomFirst: string[], desiredTopFirst: string[]): string[] | null {
  if (currentBottomFirst.length !== desiredTopFirst.length) return null;
  const known = new Set(currentBottomFirst);
  if (desiredTopFirst.some((id) => !known.has(id)) || new Set(desiredTopFirst).size !== desiredTopFirst.length) return null;
  return [...desiredTopFirst].reverse();
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

const TYPE_NAMES: Record<string, string> = {
  textbox: "Text", itext: "Text", text: "Text", rect: "Rectangle", circle: "Circle", ellipse: "Ellipse",
  triangle: "Triangle", line: "Line", polygon: "Polygon", image: "Image", activeselection: "Selection",
};
export const typeLabel = (type: string) => TYPE_NAMES[type.toLowerCase()] ?? "Layer";