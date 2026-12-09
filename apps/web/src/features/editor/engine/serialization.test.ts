import { describe, expect, it } from "vitest";
import { collectFontFamilies, fromStoredJson, toStoredJson } from "./serialization";

const resolve = (p: string) => `http://api.test${p}`;

describe("serialization", () => {
  const runtime = {
    version: "6.9.1",
    objects: [
      { type: "Textbox", id: "t", text: "Hi", fontFamily: "Poppins" },
      { type: "Image", id: "i", src: "http://old-host:8000/api/v1/files/abc.png", assetPath: "/api/v1/files/abc.png", crossOrigin: "anonymous" },
    ],
  };

  it("stores images by relative asset path, not by host URL", () => {
    const stored = toStoredJson(runtime);
    expect(stored.objects[1]).toMatchObject({ src: "/api/v1/files/abc.png", assetPath: "/api/v1/files/abc.png" });
    expect(stored.objects[1]).not.toHaveProperty("crossOrigin");
  });

  it("restores images against the current API host with CORS enabled", () => {
    const restored = fromStoredJson(toStoredJson(runtime), resolve);
    expect(restored.objects[1]).toMatchObject({ src: "http://api.test/api/v1/files/abc.png", crossOrigin: "anonymous" });
  });

  it("round-trips non-image objects unchanged and doesn't mutate its input", () => {
    const stored = toStoredJson(runtime);
    const snapshot = JSON.stringify(stored);
    expect(fromStoredJson(stored, resolve).objects[0]).toEqual(runtime.objects[0]);
    expect(JSON.stringify(stored)).toBe(snapshot);
  });

  it("collects font families for preloading", () => {
    expect(collectFontFamilies(runtime)).toEqual(["Poppins"]);
  });
});
describe("assets and templates in documents", () => {
  const svgAsset = { type: "Image", id: "s", src: "http://old:8000/api/v1/files/" + "a".repeat(32) + ".svg", assetPath: "/api/v1/files/" + "a".repeat(32) + ".svg", width: 100, height: 60 };

  it("stores an inserted SVG/PNG asset by its library path so it survives host changes and reopen", () => {
    const stored = toStoredJson({ objects: [svgAsset] });
    expect(stored.objects[0]!.src).toBe(svgAsset.assetPath);
    const reopened = fromStoredJson(JSON.parse(JSON.stringify(stored)), resolve); // simulate save -> API -> reload
    expect(reopened.objects[0]).toMatchObject({ src: `http://api.test${svgAsset.assetPath}`, assetPath: svgAsset.assetPath, crossOrigin: "anonymous" });
  });

  it("loads template documents (no images) unchanged, ready for the editor", () => {
    const template = { version: "6.9.1", objects: [{ type: "Rect", id: "r", left: 0, top: 0, width: 10, height: 10, fill: "#fff" }, { type: "Textbox", id: "t", text: "Hi", fontFamily: "Poppins" }] };
    expect(fromStoredJson(template, resolve)).toEqual(template);
    expect(collectFontFamilies(template)).toEqual(["Poppins"]); // fonts are preloaded before the first render
  });

  it("is idempotent: re-saving a reopened design doesn't change image references", () => {
    const once = toStoredJson(fromStoredJson(toStoredJson({ objects: [svgAsset] }), resolve));
    const twice = toStoredJson(fromStoredJson(once, resolve));
    expect(twice).toEqual(once);
  });
});
