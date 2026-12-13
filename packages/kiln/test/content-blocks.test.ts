// The pure helpers behind the content blocks (FAQ section, Comparison table, Plan comparison, Blog grid, Changelog feed)
// and the folds into Newsletter signup and Stats band.
import { describe, expect, it } from "vitest";
import {
  CONTENT_WORLD,
  CONTENT_WORLD_LAND,
  contentCellNote,
  contentCellValue,
  contentCountBy,
  contentEmailLooksValid,
  contentFold,
  contentGroupByMonth,
  contentHighlight,
  contentMatches,
  contentMonthKey,
  contentPage,
  contentRowDiffers,
  contentSnippet,
  contentWorldCell,
  contentWorldNearestLand,
} from "../src/core/content-blocks.js";

describe("search", () => {
  it("folds case and accents", () => {
    expect(contentFold("Résumé ÉCOLE")).toBe("resume ecole");
    expect(contentMatches("Can I export my résumé?", "RESUME")).toBe(true);
    expect(contentMatches("Billing", "  ")).toBe(true);
    expect(contentMatches("Billing", "invoice")).toBe(false);
  });

  it("splits text around every match and keeps the original spelling", () => {
    expect(contentHighlight("Install Kiln, then kiln install", "kiln")).toEqual([
      { text: "Install ", match: false },
      { text: "Kiln", match: true },
      { text: ", then ", match: false },
      { text: "kiln", match: true },
      { text: " install", match: false },
    ]);
    expect(contentHighlight("Café opening hours", "cafe")).toEqual([
      { text: "Café", match: true },
      { text: " opening hours", match: false },
    ]);
    expect(contentHighlight("Ünïcode résumé", "resume")).toEqual([
      { text: "Ünïcode ", match: false },
      { text: "résumé", match: true },
    ]);
  });

  it("returns the whole text unmatched for an empty query, and nothing for empty text", () => {
    expect(contentHighlight("Billing", "")).toEqual([{ text: "Billing", match: false }]);
    expect(contentHighlight("", "")).toEqual([]);
    expect(contentHighlight("Billing", "tax")).toEqual([{ text: "Billing", match: false }]);
  });

  it("cuts a snippet around the first match on word boundaries", () => {
    const answer =
      "The desktop and phone apps record offline and sync when you reconnect, and edits made on two devices are merged entry by entry.";
    const snippet = contentSnippet(answer, "devices", 20, 20)!;
    expect(snippet.startsWith("…")).toBe(true);
    expect(snippet.endsWith("…")).toBe(true);
    expect(snippet).toContain("devices");
    expect(snippet).not.toMatch(/^…\s|\s…$/);
    expect(contentSnippet("Short answer here", "short")).toBe("Short answer here");
    expect(contentSnippet("Short answer", "missing")).toBeNull();
    expect(contentSnippet("Short answer", " ")).toBeNull();
  });
});

describe("comparisons", () => {
  it("reads values and notes, treating a missing cell as not included", () => {
    expect(contentCellValue(true)).toBe(true);
    expect(contentCellValue({ value: "partial", note: "Desktop only" })).toBe("partial");
    expect(contentCellValue(undefined)).toBe(false);
    expect(contentCellNote({ value: true, note: "Business plan" })).toBe("Business plan");
    expect(contentCellNote("12")).toBeUndefined();
  });

  it("keeps a row only when the chosen columns differ", () => {
    const row = { folio: true, wiki: { value: true, note: "Business plan" }, docs: false };
    expect(contentRowDiffers(row, ["folio", "wiki"])).toBe(false);
    expect(contentRowDiffers(row, ["folio", "wiki", "docs"])).toBe(true);
    expect(contentRowDiffers({ a: "12", b: "12" }, ["a", "b"])).toBe(false);
    expect(contentRowDiffers({ a: false }, ["a", "missing"])).toBe(false);
  });
});

describe("paging", () => {
  const post = (id: string, date: string, category: string, featured = false) => ({ id, date, category, featured });
  const posts = [
    post("a", "2026-08-01", "Design"),
    post("b", "2026-11-04", "Design", true),
    post("c", "2026-10-28", "Engineering"),
    post("d", "2026-10-15", "Product"),
    post("e", "2026-09-21", "Company"),
    post("f", "2026-12-01", "Engineering"),
  ];

  it("sorts newest first, takes out the featured post and pages the rest", () => {
    const one = contentPage(posts, { category: null, page: 1, pageSize: 2, showFeatured: true });
    expect(one.featured?.id).toBe("b");
    expect(one.posts.map((p) => p.id)).toEqual(["f", "c"]);
    expect(one.total).toBe(5);
    expect(one.pageCount).toBe(3);
    const three = contentPage(posts, { category: null, page: 3, pageSize: 2, showFeatured: true });
    expect(three.posts.map((p) => p.id)).toEqual(["a"]);
  });

  it("features the newest post when none is marked, and none when only one is left", () => {
    expect(contentPage(posts, { category: "Engineering", page: 1, pageSize: 6, showFeatured: true }).featured?.id).toBe("f");
    const alone = contentPage(posts, { category: "Product", page: 1, pageSize: 6, showFeatured: true });
    expect(alone.featured).toBeNull();
    expect(alone.posts.map((p) => p.id)).toEqual(["d"]);
    expect(contentPage(posts, { category: null, page: 1, pageSize: 6, showFeatured: false }).featured).toBeNull();
  });

  it("clamps the page and the page size", () => {
    expect(contentPage(posts, { category: null, page: 9, pageSize: 2, showFeatured: true }).page).toBe(3);
    expect(contentPage(posts, { category: null, page: 0, pageSize: 2, showFeatured: true }).page).toBe(1);
    expect(contentPage(posts, { category: null, page: Number.NaN, pageSize: 0, showFeatured: false }).posts).toHaveLength(1);
    const none = contentPage(posts, { category: "Legal", page: 2, pageSize: 6, showFeatured: true });
    expect(none).toMatchObject({ page: 1, pageCount: 1, total: 0, featured: null, posts: [] });
  });
});

describe("grouping", () => {
  it("counts every kind, including kinds with no items", () => {
    const items = [{ kind: "new" as const }, { kind: "fixed" as const }, { kind: "new" as const }];
    expect(contentCountBy(items, ["new", "improved", "fixed"])).toEqual({ new: 2, improved: 0, fixed: 1 });
  });

  it("groups by month, newest month first, keeping the order inside a month", () => {
    expect(contentMonthKey("2026-11-04")).toBe("2026-11");
    const groups = contentGroupByMonth([
      { id: 1, date: "2026-11-18" },
      { id: 2, date: "2026-12-02" },
      { id: 3, date: "2026-11-04" },
      { id: 4, date: "soon" },
    ]);
    expect(groups.map((g) => g.key)).toEqual(["2026-12", "2026-11", ""]);
    expect(groups[1]!.items.map((i) => i.id)).toEqual([1, 3]);
  });
});

describe("email", () => {
  it("accepts complete addresses and rejects incomplete ones", () => {
    expect(contentEmailLooksValid("  ana@studio.dev ")).toBe(true);
    expect(contentEmailLooksValid("ana@studio")).toBe(false);
    expect(contentEmailLooksValid("ana studio@dev.io")).toBe(false);
    expect(contentEmailLooksValid("")).toBe(false);
  });
});

describe("the dotted world", () => {
  it("decodes one cell per column and row", () => {
    expect(CONTENT_WORLD_LAND).toHaveLength(CONTENT_WORLD.columns * CONTENT_WORLD.rows);
    expect(CONTENT_WORLD_LAND.filter(Boolean).length).toBeGreaterThan(400);
  });

  it("maps coordinates to cells, wrapping longitude and clamping latitude", () => {
    expect(contentWorldCell(-168, 76)).toEqual([0, 0]);
    expect(contentWorldCell(0, 0)).toEqual([37, 17]);
    expect(contentWorldCell(140, 0)).toEqual([68, 17]);
    expect(contentWorldCell(500, -89)).toEqual([68, 29]);
    expect(contentWorldCell(-220, 90)).toEqual([68, 0]);
  });

  it("snaps a point to the nearest land dot", () => {
    for (const [lon, lat] of [
      [13.4, 52.5], // Berlin
      [-9.1, 38.7], // Lisbon, on the coast
      [174.8, -41.3], // Wellington
    ] as const) {
      expect(CONTENT_WORLD_LAND[contentWorldNearestLand(lon, lat)]).toBe(true);
    }
  });
});
