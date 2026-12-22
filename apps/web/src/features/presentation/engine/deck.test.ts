import { describe, expect, it, vi } from "vitest";
import { DeckStore } from "./deck";
import { LAYOUTS, buildLayout } from "./layouts";
import { fitTransform, scaleCanvasJson } from "./scale";

const slide = (id: string, objects: Record<string, unknown>[] = []) => ({ id, layout: "blank", canvas_json: { objects }, background_color: "#FFFFFF", notes: "", is_hidden: false });
const make = () => new DeckStore({ slide_width: 1920, slide_height: 1080, slides: [slide("a"), slide("b"), slide("c")] });
const ids = (d: DeckStore) => d.getState().slides.map((s) => s.id);

describe("DeckStore structure", () => {
  it("starts on the first slide and sends no content when nothing changed", () => {
    const d = make();
    expect(d.getState().activeId).toBe("a");
    const { body, revs } = d.buildSave();
    expect(Object.keys(revs)).toEqual([]);
    expect(body.slides.every((s) => !("canvas_json" in s))).toBe(true);
  });

  it("adds after a given slide, makes it active and includes its content in the next save", () => {
    const d = make();
    const added = d.addSlide("title", "a");
    expect(ids(d)).toEqual(["a", added.id, "b", "c"]);
    expect(d.getState().activeId).toBe(added.id);
    const { body } = d.buildSave();
    expect(body.slides[1]!.canvas_json?.objects.length).toBeGreaterThan(0);
    expect(body.slides[0]).not.toHaveProperty("canvas_json");
  });

  it("duplicates with a new id and an independent copy of the content", () => {
    const d = new DeckStore({ slide_width: 100, slide_height: 100, slides: [slide("a", [{ type: "Rect", left: 1 }])] });
    const copy = d.duplicateSlide("a")!;
    expect(copy.id).not.toBe("a");
    (copy.canvas_json.objects[0] as { left: number }).left = 99;
    expect((d.getState().slides[0]!.canvas_json.objects[0] as { left: number }).left).toBe(1);
  });

  it("refuses to delete the last slide and moves the selection when the active one is deleted", () => {
    const d = make();
    d.setActive("b");
    expect(d.deleteSlide("b")!.id).toBe("c");
    expect(ids(d)).toEqual(["a", "c"]);
    d.deleteSlide("c");
    expect(d.deleteSlide("a")).toBeNull();
    expect(ids(d)).toEqual(["a"]);
  });

  it("reorders, and ignores lists that are not a permutation", () => {
    const d = make();
    d.reorder(["c", "a", "b"]);
    expect(ids(d)).toEqual(["c", "a", "b"]);
    d.reorder(["c", "a"]);
    d.reorder(["c", "a", "x"]);
    expect(ids(d)).toEqual(["c", "a", "b"]);
    d.move("c", 1);
    expect(ids(d)).toEqual(["a", "c", "b"]);
    d.move("a", -1);
    expect(ids(d)).toEqual(["a", "c", "b"]);
  });

  it("notifies dirty listeners for edits but not for changing the active slide", () => {
    const d = make();
    const dirty = vi.fn();
    d.onDirty(dirty);
    d.setActive("b");
    expect(dirty).not.toHaveBeenCalled();
    d.updateMeta("b", { notes: "hi", is_hidden: true });
    d.reorder(["b", "a", "c"]);
    expect(dirty).toHaveBeenCalledTimes(2);
    expect(d.getState().slides[0]).toMatchObject({ notes: "hi", is_hidden: true });
  });
});

describe("DeckStore saving", () => {
  it("sends content only for changed slides and only clears what was actually sent", () => {
    const d = make();
    d.updateContent("a", { canvas_json: { objects: [{ type: "Rect" }] }, background_color: "#000000" });
    const first = d.buildSave();
    expect(Object.keys(first.revs)).toEqual(["a"]);
    // the user edits again while the first save is in flight
    d.updateContent("a", { canvas_json: { objects: [{ type: "Rect" }, { type: "Circle" }] }, background_color: "#000000" });
    d.markSaved(first.revs);
    const second = d.buildSave();
    expect(second.body.slides[0]!.canvas_json?.objects).toHaveLength(2); // newer edit is still pending
    d.markSaved(second.revs);
    expect(d.buildSave().body.slides.every((s) => !("canvas_json" in s))).toBe(true);
  });

  it("a failed save leaves content pending (nothing marked saved)", () => {
    const d = make();
    d.updateContent("b", { canvas_json: { objects: [] }, background_color: "#FFFFFF" });
    d.buildSave();
    expect(Object.keys(d.buildSave().revs)).toEqual(["b"]);
  });

  it("load() replaces the deck and marks it clean", () => {
    const d = make();
    d.updateContent("a", { canvas_json: { objects: [] }, background_color: "#FFFFFF" });
    d.load({ slide_width: 1280, slide_height: 720, slides: [slide("z")] });
    expect(d.getState()).toMatchObject({ activeId: "z", width: 1280 });
    expect(Object.keys(d.buildSave().revs)).toEqual([]);
  });

  it("resize scales content and invalidates history", () => {
    const d = new DeckStore({ slide_width: 1000, slide_height: 500, slides: [slide("a", [{ type: "Rect", left: 100, top: 50, scaleX: 1, scaleY: 1 }])] });
    d.resize(2000, 1000, true);
    const o = d.getState().slides[0]!.canvas_json.objects[0] as Record<string, number>;
    expect([o.left, o.top, o.scaleX]).toEqual([200, 100, 2]);
    expect(Object.keys(d.buildSave().revs)).toEqual(["a"]);
    d.resize(1000, 500, false);
    expect((d.getState().slides[0]!.canvas_json.objects[0] as Record<string, number>).left).toBe(200); // unscaled
  });
});

describe("scale + layouts", () => {
  it("fits into a taller slide by width and centres vertically", () => {
    expect(fitTransform({ width: 1920, height: 1080 }, { width: 1080, height: 1080 })).toEqual({ s: 0.5625, dx: 0, dy: 236.25 });
  });
  it("is a no-op for an unchanged size", () => {
    const j = { objects: [{ left: 5 }] };
    expect(scaleCanvasJson(j, { width: 10, height: 10 }, { width: 10, height: 10 })).toBe(j);
  });
  it("builds every layout with unique ids, inside the slide", () => {
    for (const { id } of LAYOUTS) {
      const { objects } = buildLayout(id, 1920, 1080);
      const seen = new Set(objects.map((o) => o.id));
      expect(seen.size).toBe(objects.length);
      for (const o of objects) expect((o.left as number) >= 0 && (o.left as number) < 1920 && (o.top as number) >= 0 && (o.top as number) < 1080).toBe(true);
    }
    expect(buildLayout("blank", 100, 100).objects).toEqual([]);
  });
});
