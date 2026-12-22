import { describe, expect, it } from "vitest";
import { DEFAULT_APPEARANCE, parseAppearance } from "./appearance";

describe("parseAppearance", () => {
  it("returns defaults for empty or corrupt input", () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("not json")).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("42")).toEqual(DEFAULT_APPEARANCE);
  });
  it("keeps valid values", () => {
    const a = parseAppearance(JSON.stringify({ accent: "custom", customAccent: "#12ab9f", gradient: "sunset", backdrop: false, motion: "reduced" }));
    expect(a).toEqual({ accent: "custom", customAccent: "#12ab9f", gradient: "sunset", backdrop: false, motion: "reduced" });
  });
  it("rejects unknown accents, bad colours and bad types field by field", () => {
    const a = parseAppearance(JSON.stringify({ accent: "hotpink", customAccent: "red", gradient: "nope", backdrop: "yes", motion: "fast" }));
    expect(a).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance(JSON.stringify({ accent: "rose", gradient: "zzz" }))).toEqual({ ...DEFAULT_APPEARANCE, accent: "rose" });
  });
});
