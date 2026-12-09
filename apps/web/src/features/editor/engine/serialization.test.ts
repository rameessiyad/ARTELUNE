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