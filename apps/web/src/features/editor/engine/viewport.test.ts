import { describe, expect, it } from "vitest";
import { centeredVpt, fitZoom, stepZoom, toDesignPoint, zoomAtPoint, type Vpt } from "./viewport";

describe("viewport math", () => {
  it("fits a 1080 artboard into a 1000x800 viewport without exceeding it", () => {
    const z = fitZoom(1000, 800, 1080, 1080);
    expect(1080 * z).toBeLessThanOrEqual(800 - 144 + 0.01);
  });

  it("centers the artboard", () => {
    const vpt = centeredVpt(1000, 800, 1000, 400, 1);
    expect([vpt[4], vpt[5]]).toEqual([0, 200]);
  });

  it("keeps the design point under the cursor fixed when zooming", () => {
    const start: Vpt = [1, 0, 0, 1, 100, 50];
    const cursor = { x: 400, y: 300 };
    const before = toDesignPoint(start, cursor.x, cursor.y);
    const next = zoomAtPoint(start, cursor, 2.5);
    const after = toDesignPoint(next, cursor.x, cursor.y);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("clamps zoom and steps through presets", () => {
    expect(zoomAtPoint([1, 0, 0, 1, 0, 0], { x: 0, y: 0 }, 100)[0]).toBe(8);
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(1, -1)).toBe(0.75);
    expect(stepZoom(8, 1)).toBe(8);
    expect(stepZoom(0.05, -1)).toBe(0.05);
  });
});