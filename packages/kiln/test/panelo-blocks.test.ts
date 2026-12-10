// The pure helpers behind the Panelo blocks (sign in and up, appearance settings, workspace sidebar, planner).
import { describe, expect, it } from "vitest";
import {
  dayKey,
  eventLanes,
  filterTree,
  formatDuration,
  formatHour,
  formatTimeRange,
  isoWeek,
  looksLikeEmail,
  monthGridDays,
  nextUpEvent,
  normalizeHex,
  paintingDots,
  seededRandom,
  slugify,
  startOfWeek,
  treeIds,
  treePath,
} from "../src/core/panelo-blocks.js";

const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);

describe("form helpers", () => {
  it("accepts addresses that look like email and nothing else", () => {
    expect(looksLikeEmail("mira@example.com")).toBe(true);
    expect(looksLikeEmail("  mira@example.com ")).toBe(true);
    expect(looksLikeEmail("mira@example")).toBe(false);
    expect(looksLikeEmail("mira example.com")).toBe(false);
    expect(looksLikeEmail("")).toBe(false);
  });

  it("turns a workspace name into a URL part", () => {
    expect(slugify("Northwind Trading Co.")).toBe("northwind-trading-co");
    expect(slugify("  Café   Lumen!  ")).toBe("cafe-lumen");
    expect(slugify("A".repeat(40))).toHaveLength(32);
    expect(slugify("a very long workspace name that goes on")).not.toMatch(/-$/);
    expect(slugify("!!!")).toBe("");
  });

  it("normalises hex colours and rejects the rest", () => {
    expect(normalizeHex("2c68f6")).toBe("#2C68F6");
    expect(normalizeHex("#2C68F6")).toBe("#2C68F6");
    expect(normalizeHex(" #abc ")).toBe("#AABBCC");
    expect(normalizeHex("2c68f")).toBeNull();
    expect(normalizeHex("blue")).toBeNull();
    expect(normalizeHex("#2c68f6ff")).toBeNull();
  });
});

describe("tree helpers", () => {
  const tree = [
    { id: "home", label: "Home" },
    {
      id: "website",
      label: "Website refresh",
      children: [
        { id: "roadmap", label: "Roadmap" },
        { id: "backlog", label: "Backlog", children: [{ id: "bugs", label: "Bugs" }] },
      ],
    },
  ];

  it("keeps matches and the parents that lead to them", () => {
    expect(filterTree(tree, "")).toBe(tree);
    expect(filterTree(tree, "ROAD")).toEqual([{ id: "website", label: "Website refresh", children: [{ id: "roadmap", label: "Roadmap" }] }]);
    expect(filterTree(tree, "bug")[0].children?.[0]).toEqual({ id: "backlog", label: "Backlog", children: [{ id: "bugs", label: "Bugs" }] });
    // A matching parent keeps all its children.
    expect(filterTree(tree, "website")[0].children).toHaveLength(2);
    expect(filterTree(tree, "zzz")).toEqual([]);
  });

  it("lists ids depth first and finds the path to one", () => {
    expect(treeIds(tree)).toEqual(["home", "website", "roadmap", "backlog", "bugs"]);
    expect(treePath(tree, "bugs")).toEqual(["website", "backlog"]);
    expect(treePath(tree, "home")).toEqual([]);
    expect(treePath(tree, "nope")).toBeNull();
  });
});

describe("date helpers", () => {
  it("finds the start of the week from Monday or Sunday", () => {
    // Thursday 10 December 2026.
    expect(dayKey(startOfWeek(at(10, 15)))).toBe("2026-12-07");
    expect(dayKey(startOfWeek(at(10, 15), 0))).toBe("2026-12-06");
    expect(dayKey(startOfWeek(at(13, 9)))).toBe("2026-12-07");
    expect(dayKey(startOfWeek(at(13, 9), 0))).toBe("2026-12-13");
  });

  it("numbers ISO weeks across year ends", () => {
    expect(isoWeek(at(10, 12))).toBe(50);
    expect(isoWeek(new Date(2026, 0, 1))).toBe(1);
    expect(isoWeek(new Date(2027, 0, 1))).toBe(53);
    expect(isoWeek(new Date(2021, 0, 3))).toBe(53);
  });

  it("lays out six full weeks for a month", () => {
    const days = monthGridDays(at(10, 12));
    expect(days).toHaveLength(42);
    expect(dayKey(days[0])).toBe("2026-11-30");
    expect(days[0].getDay()).toBe(1);
    expect(monthGridDays(at(10, 12), 0)[0].getDay()).toBe(0);
  });

  it("formats times the way people read them", () => {
    expect(formatTimeRange(at(10, 10), at(10, 11, 30), { compact: true })).toBe("10 – 11:30 AM");
    expect(formatTimeRange(at(10, 11), at(10, 13), { compact: true })).toBe("11 AM – 1 PM");
    expect(formatTimeRange(at(10, 10), at(10, 11, 30))).toBe("10:00 AM – 11:30 AM");
    expect(formatTimeRange(at(10, 14, 5), at(10, 15), { hour24: true })).toBe("14:05 – 15:00");
    expect(formatDuration(at(10, 10), at(10, 10, 30))).toBe("30 min");
    expect(formatDuration(at(10, 10), at(10, 11))).toBe("1 hr");
    expect(formatDuration(at(10, 10), at(10, 11, 30))).toBe("1 hr 30 min");
    expect(formatHour(12)).toBe("Noon");
    expect(formatHour(9)).toBe("9 AM");
    expect(formatHour(21, true)).toBe("21:00");
  });
});

describe("planner helpers", () => {
  it("puts overlapping events side by side, and only while they overlap", () => {
    const lanes = eventLanes([
      { id: "a", start: at(10, 9), end: at(10, 10) },
      { id: "b", start: at(10, 9, 30), end: at(10, 11) },
      { id: "c", start: at(10, 10), end: at(10, 10, 30) },
      { id: "d", start: at(10, 14), end: at(10, 15) },
    ]);
    expect(lanes.get("a")).toEqual({ lane: 0, of: 2 });
    expect(lanes.get("b")).toEqual({ lane: 1, of: 2 });
    // c starts when a ends, so it reuses a's lane.
    expect(lanes.get("c")).toEqual({ lane: 0, of: 2 });
    expect(lanes.get("d")).toEqual({ lane: 0, of: 1 });
  });

  it("picks the event running now or starting soon", () => {
    const events = [
      { id: "past", start: at(10, 8), end: at(10, 9) },
      { id: "later", start: at(10, 13), end: at(10, 14) },
      { id: "soon", start: at(10, 10, 40), end: at(10, 11) },
      { id: "now", start: at(10, 9, 45), end: at(10, 10, 30) },
    ];
    expect(nextUpEvent(events, at(10, 10))?.id).toBe("now");
    expect(nextUpEvent(events, at(10, 10, 35))?.id).toBe("soon");
    expect(nextUpEvent(events, at(10, 11, 30))).toBeUndefined();
    expect(nextUpEvent(events, at(10, 11, 30), 120)?.id).toBe("later");
  });
});

describe("the painting", () => {
  it("is the same picture for the same seed, and covers its canvas without straying far past it", () => {
    expect(paintingDots(120, 80, 6)).toEqual(paintingDots(120, 80, 6));
    expect(paintingDots(120, 80, 6, 1)).not.toEqual(paintingDots(120, 80, 6, 2));
    const dots = paintingDots(120, 80, 6);
    expect(dots.length).toBeGreaterThan(100);
    // Dots run a little past each edge so the edges are painted too.
    const margin = 6 * 4;
    for (const d of dots) {
      expect(d.x).toBeGreaterThanOrEqual(-margin);
      expect(d.x).toBeLessThanOrEqual(120 + margin);
      expect(d.y).toBeGreaterThanOrEqual(-margin);
      expect(d.y).toBeLessThanOrEqual(80 + margin);
    }
    expect(dots.some((d) => d.x < 6 && d.y < 6)).toBe(true);
    expect(dots.some((d) => d.x > 114 && d.y > 74)).toBe(true);
  });

  it("draws numbers from a seeded generator", () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    const run = Array.from({ length: 5 }, () => a());
    expect(run).toEqual(Array.from({ length: 5 }, () => b()));
    for (const n of run) expect(n >= 0 && n < 1).toBe(true);
  });
});
