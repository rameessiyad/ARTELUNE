import { describe, expect, it } from "vitest";
import { moveItem, toStackOrder, typeLabel } from "./layers";

describe("layer ordering", () => {
  it("converts the panel's top-first order into Fabric's bottom-first stacking order", () => {
    expect(toStackOrder(["a", "b", "c"], ["a", "c", "b"])).toEqual(["b", "c", "a"]);
  });

  it("rejects orders that add, drop or duplicate layers", () => {
    expect(toStackOrder(["a", "b"], ["a"])).toBeNull();
    expect(toStackOrder(["a", "b"], ["a", "x"])).toBeNull();
    expect(toStackOrder(["a", "b"], ["a", "a"])).toBeNull();
  });

  it("moves items and names types", () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 5, 0)).toEqual([1, 2, 3]);
    expect(typeLabel("Textbox")).toBe("Text");
  });
});