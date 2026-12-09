import { describe, expect, it } from "vitest";
import { History } from "./history";

describe("History", () => {
  it("undoes and redoes through recorded states", () => {
    const h = new History();
    h.reset("a");
    h.push("b");
    h.push("c");
    expect(h.undo()).toBe("b");
    expect(h.undo()).toBe("a");
    expect(h.undo()).toBeNull();
    expect(h.redo()).toBe("b");
    expect(h.redo()).toBe("c");
    expect(h.canRedo).toBe(false);
  });

  it("ignores no-op pushes so identical states aren't separate steps", () => {
    const h = new History();
    h.reset("a");
    expect(h.push("a")).toBe(false);
    expect(h.canUndo).toBe(false);
  });

  it("drops the redo branch after a new edit", () => {
    const h = new History();
    h.reset("a");
    h.push("b");
    h.undo();
    h.push("c");
    expect(h.canRedo).toBe(false);
    expect(h.undo()).toBe("a");
  });

  it("enforces the history limit by discarding the oldest states", () => {
    const h = new History(3);
    h.reset("0");
    for (const s of ["1", "2", "3", "4"]) h.push(s);
    expect(h.undo()).toBe("3");
    expect(h.undo()).toBe("2");
    expect(h.undo()).toBeNull();
  });
});