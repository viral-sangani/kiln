// The pure helpers behind the stats and workforce blocks (Social overview, Social dashboard, Workforce command).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  WORLD_GRID,
  WORLD_ROWS,
  downloadText,
  filterCommandGroups,
  gaugeBand,
  gaugeSegments,
  groupByTime,
  heatLevel,
  peakCell,
  signedCount,
  weekDays,
  worldDotsPath,
  worldPlace,
} from "../src/core/stats-pages.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("numbers and dates", () => {
  it("signs counts with a true minus and leaves zero bare", () => {
    expect(signedCount(6148)).toBe("+6,148");
    expect(signedCount(-1942)).toBe("−1,942");
    expect(signedCount(0)).toBe("0");
    expect(signedCount(0.4)).toBe("0");
    expect(signedCount(12.6, "de-DE")).toBe("+13");
    expect(signedCount(-12_345, "de-DE")).toBe("−12.345");
  });

  it("lists the seven days of the week that holds a day, from Monday or Sunday", () => {
    const sunday = new Date(2026, 11, 13, 15);
    const fromMonday = weekDays(sunday);
    expect(fromMonday).toHaveLength(7);
    expect(fromMonday[0]).toEqual(new Date(2026, 11, 7));
    expect(fromMonday[6]).toEqual(new Date(2026, 11, 13));
    const fromSunday = weekDays(sunday, 0);
    expect(fromSunday[0]).toEqual(new Date(2026, 11, 13));
    expect(fromSunday[6]).toEqual(new Date(2026, 11, 19));
    // Across a month and a year.
    expect(weekDays(new Date(2027, 0, 1))[0]).toEqual(new Date(2026, 11, 28));
  });

  it("groups items that share a start time, in time order", () => {
    const at = (h: number) => new Date(2026, 11, 13, h);
    const groups = groupByTime([
      { id: "c", at: at(14) },
      { id: "a", at: at(10) },
      { id: "b", at: at(10) },
    ]);
    expect(groups.map((g) => [g.at.getHours(), g.items.map((i) => i.id)])).toEqual([
      [10, ["a", "b"]],
      [14, ["c"]],
    ]);
    expect(groupByTime([])).toEqual([]);
  });

  it("downloads text through a temporary link, with a byte order mark for CSV", () => {
    const blobs: Blob[] = [];
    const create = vi.fn((blob: Blob) => (blobs.push(blob), "blob:kiln"));
    vi.stubGlobal("URL", Object.assign(function () {}, { createObjectURL: create, revokeObjectURL: vi.fn() }));
    const click = vi.fn();
    const link = { href: "", download: "", rel: "", click, remove: vi.fn() };
    // These tests run in Node, so the document is a stand-in too.
    const createElement = vi.fn(() => link);
    const append = vi.fn();
    vi.stubGlobal("document", { createElement, body: { append } });
    downloadText("a,b\n1,2", "export.csv");
    expect(createElement).toHaveBeenCalledWith("a");
    expect(append).toHaveBeenCalled();
    expect(link.download).toBe("export.csv");
    expect(link.href).toBe("blob:kiln");
    expect(click).toHaveBeenCalled();
    expect(blobs[0]!.type).toBe("text/csv;charset=utf-8");
    expect(blobs[0]!.size).toBe(3 + 7); // the BOM is three bytes in UTF-8
    downloadText("{}", "data.json", "application/json");
    expect(blobs[1]!.size).toBe(2);
    vi.unstubAllGlobals();
  });
});

describe("heatmap", () => {
  it("finds the busiest cell, the first one on a tie", () => {
    expect(
      peakCell([
        [1, 4, 2],
        [3, 9, 9],
      ]),
    ).toEqual([1, 1]);
    expect(peakCell([])).toEqual([0, 0]);
  });

  it("steps values onto five uneven levels", () => {
    expect(heatLevel(0, 0, 100)).toBe(0);
    expect(heatLevel(41, 0, 100)).toBe(0);
    expect(heatLevel(42, 0, 100)).toBe(1);
    expect(heatLevel(60, 0, 100)).toBe(2);
    expect(heatLevel(74, 0, 100)).toBe(3);
    expect(heatLevel(87, 0, 100)).toBe(4);
    expect(heatLevel(100, 0, 100)).toBe(4);
    // Out of range clamps; a flat grid is all level 0.
    expect(heatLevel(140, 0, 100)).toBe(4);
    expect(heatLevel(-5, 0, 100)).toBe(0);
    expect(heatLevel(7, 7, 7)).toBe(0);
  });
});

describe("segmented gauge", () => {
  it("splits the sweep in order against the goal and leaves the rest", () => {
    const { segments, rest } = gaugeSegments(
      [
        { id: "a", value: 300 },
        { id: "b", value: 100 },
      ],
      800,
      196,
      212,
    );
    expect(segments.map((s) => [s.id, s.from, s.to])).toEqual([
      ["a", 196, 196 - 79.5],
      ["b", 196 - 79.5, 196 - 106],
    ]);
    expect(rest).toEqual({ from: 90, to: -16 });
  });

  it("scales to the total once the goal is met, and ignores negative values", () => {
    const { segments, rest } = gaugeSegments(
      [
        { id: "a", value: 600 },
        { id: "b", value: 600 },
        { id: "c", value: -50 },
      ],
      1000,
      180,
      180,
    );
    expect(rest).toBeNull();
    expect(segments.map((s) => s.to)).toEqual([90, 0, 0]);
  });

  it("draws a band as two arcs, inset for rounded corners, and nothing when it is too short", () => {
    const band = gaugeBand(180, 0, 100, 60);
    expect(band).toBe("M-100 0A100 100 0 0 1 100 0L60 0A60 60 0 0 0 -60 0Z");
    expect(gaugeBand(196, -16, 100, 60)).toContain(" 0 1 1 ");
    const rounded = gaugeBand(180, 0, 100, 60, 8);
    expect(rounded).toMatch(/^M-?\d+(\.\d+)? -?\d+(\.\d+)?A96 96 /);
    expect(rounded).toContain("A64 64 ");
    expect(gaugeBand(90, 89.9, 100, 60, 8)).toBe("");
  });
});

describe("land map", () => {
  it("draws one dot per land cell below the skipped rows", () => {
    const dots = worldDotsPath().match(/M/g)?.length ?? 0;
    const land = WORLD_GRID.rows
      .slice(WORLD_GRID.rows.length - WORLD_ROWS)
      .join("")
      .split("")
      .reduce((n, hex) => n + parseInt(hex, 16).toString(2).replaceAll("0", "").length, 0);
    expect(dots).toBe(land);
    expect(dots).toBeGreaterThan(400);
    expect(worldDotsPath()).toMatch(/^M\d+\.5 \d+\.5h0/);
  });

  it("places latitude and longitude on the grid", () => {
    const greenwich = worldPlace(0, 0);
    expect(greenwich.x).toBe(32);
    const north = worldPlace(51.5, 0);
    expect(north.y).toBeLessThan(greenwich.y);
    expect(worldPlace(0, -180).x).toBe(0);
    expect(worldPlace(0, 180).x).toBe(64);
    // Rounded to three decimals, so the server and the browser agree.
    expect(String(worldPlace(37.5, 127).y)).toMatch(/^\d+(\.\d{1,3})?$/);
  });
});

describe("command list", () => {
  const groups = [
    { id: "agents", items: [{ label: "Iris · Support", description: "Hand the support queue to Iris" }, { label: "Otto · Finance", description: "Spending report" }] },
    { id: "actions", items: [{ label: "Triage new tickets" }] },
  ];

  it("keeps items that hold every word, in any case and order, and drops empty groups", () => {
    expect(filterCommandGroups(groups, "")).toEqual(groups);
    expect(filterCommandGroups(groups, "   ")).toEqual(groups);
    expect(filterCommandGroups(groups, "REPORT otto").map((g) => [g.id, g.items.map((i) => i.label)])).toEqual([["agents", ["Otto · Finance"]]]);
    expect(filterCommandGroups(groups, "queue support").flatMap((g) => g.items.map((i) => i.label))).toEqual(["Iris · Support"]);
    expect(filterCommandGroups(groups, "tickets")[0]!.id).toBe("actions");
    expect(filterCommandGroups(groups, "nothing like this")).toEqual([]);
  });
});
