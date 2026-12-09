import { describe, expect, it } from "vitest";
import { templateQueryParams } from "./templates";

describe("templateQueryParams", () => {
  it("drops 'all' and blank search, keeps paging", () => {
    expect(templateQueryParams({ category: "all", q: "  " })).toEqual({ q: undefined, category: undefined, sort: undefined, limit: 24, offset: undefined });
  });
  it("maps filters", () => {
    expect(templateQueryParams({ category: "poster", q: " sale ", sort: "popular", limit: 12, offset: 12 })).toEqual({ q: "sale", category: "poster", sort: "popular", limit: 12, offset: 12 });
  });
});
