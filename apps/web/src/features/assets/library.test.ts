import { describe, expect, it } from "vitest";
import { assetQueryParams } from "@/lib/api/assets";
import { DEFAULT_FILTERS, matchesFilters } from "./filters";
import { flattenFolders } from "./folder-tree";
import { formatBytes, validateAssetFile } from "./validation";

const file = (name: string, type: string, size = 1000) => ({ name, type, size });

describe("validateAssetFile (client pre-check)", () => {
  it("accepts PNG, JPEG, WebP and SVG", () => {
    for (const [n, t] of [["a.png", "image/png"], ["a.JPG", "image/jpeg"], ["a.jpeg", "image/jpeg"], ["a.webp", "image/webp"], ["a.svg", "image/svg+xml"]] as const) expect(validateAssetFile(file(n, t))).toBeNull();
  });
  it("rejects unsupported types, mismatched MIME, empty and oversized files", () => {
    expect(validateAssetFile(file("a.gif", "image/gif"))).toMatch(/Unsupported/);
    expect(validateAssetFile(file("a.exe", "application/octet-stream"))).toMatch(/Unsupported/);
    expect(validateAssetFile(file("noext", "image/png"))).toMatch(/Unsupported/);
    expect(validateAssetFile(file("a.png", "text/html"))).toMatch(/Unsupported/);
    expect(validateAssetFile(file("a.png", "image/png", 0))).toMatch(/empty/);
    expect(validateAssetFile(file("a.png", "image/png", 11 * 1024 * 1024))).toMatch(/too large/);
    expect(validateAssetFile(file("a.svg", "image/svg+xml", 600 * 1024))).toMatch(/SVG/);
  });
  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("assetQueryParams", () => {
  it("omits defaults and maps filters to API params", () => {
    expect(assetQueryParams({})).toEqual({ limit: 40, q: undefined, file_type: undefined, folder_id: undefined, root_only: undefined, favorites: undefined, sort: undefined, offset: undefined });
    expect(assetQueryParams({ q: " logo ", fileType: "svg", folder: "f1", favorites: true, sort: "name", offset: 40 })).toMatchObject({ q: "logo", file_type: "svg", folder_id: "f1", favorites: "true", sort: "name", offset: 40 });
    expect(assetQueryParams({ folder: "root" })).toMatchObject({ root_only: "true", folder_id: undefined });
  });
});

describe("matchesFilters (does an uploaded asset belong in the open view?)", () => {
  const a = { name: "Hero.png", file_type: "png" as const, folder_id: null, is_favorite: false };
  it("matches the default view and rejects mismatches", () => {
    expect(matchesFilters(a, DEFAULT_FILTERS)).toBe(true);
    expect(matchesFilters(a, { ...DEFAULT_FILTERS, fileType: "svg" })).toBe(false);
    expect(matchesFilters(a, { ...DEFAULT_FILTERS, q: "hero" })).toBe(true);
    expect(matchesFilters(a, { ...DEFAULT_FILTERS, q: "zzz" })).toBe(false);
    expect(matchesFilters(a, { ...DEFAULT_FILTERS, favorites: true })).toBe(false);
    expect(matchesFilters(a, { ...DEFAULT_FILTERS, folder: "root" })).toBe(true);
    expect(matchesFilters({ ...a, folder_id: "f1" }, { ...DEFAULT_FILTERS, folder: "root" })).toBe(false);
    expect(matchesFilters({ ...a, folder_id: "f1" }, { ...DEFAULT_FILTERS, folder: "f1" })).toBe(true);
    expect(matchesFilters(a, { ...DEFAULT_FILTERS, folder: "f1" })).toBe(false);
  });
});

describe("flattenFolders", () => {
  const f = (id: string, name: string, parent: string | null) => ({ id, name, parent_folder_id: parent, workspace_id: "w", created_by: "u", created_at: "", updated_at: "", asset_count: 0 });
  it("orders parents before children, A–Z, with depth", () => {
    const out = flattenFolders([f("c", "Child", "p"), f("z", "Zed", null), f("p", "Parent", null)]);
    expect(out.map((n) => [n.folder.name, n.depth])).toEqual([["Parent", 0], ["Child", 1], ["Zed", 0]]);
  });
  it("keeps orphans visible", () => {
    expect(flattenFolders([f("x", "Lost", "missing")]).map((n) => n.folder.name)).toEqual(["Lost"]);
  });
});
