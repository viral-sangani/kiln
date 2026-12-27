// The pure helpers in src/core/charts-flow.ts, behind the Sankey chart, Bump chart, Composition chart, Bracket and
// Seat map.
import { describe, expect, it } from "vitest";
import {
  bracketCentres,
  bracketChampionPath,
  bracketWheel,
  bracketWheelStep,
  bumpChange,
  bumpPath,
  bumpRanks,
  compositionArea,
  compositionColumns,
  flowInitials,
  chartKey,
  flowKeys,
  flowLinkId,
  sankeyClean,
  sankeyLayout,
  sankeyStep,
  seatCabin,
  seatStep,
  type BracketShape,
} from "../src/core/charts-flow.js";

describe("shared", () => {
  it("keeps React keys unique when names repeat", () => {
    expect(flowKeys(["North", "South", "North", "North"])).toEqual(["North", "South", "North\u00001", "North\u00002"]);
  });

  it("makes two initials from a name, or the first two letters of one word", () => {
    expect(flowInitials("Harbour City")).toBe("HC");
    expect(flowInitials("  ashford   united  fc ")).toBe("AF");
    expect(flowInitials("Northgate")).toBe("NO");
    expect(flowInitials("")).toBe("");
  });
});

describe("chart keys", () => {
  it("stay unique when names repeat", () => {
    const ids = ["Mon", "Tue", "Mon"];
    expect(new Set(ids.map((_, i) => chartKey(ids, i))).size).toBe(3);
  });

  it("are worked out once per list, so thousands of points stay quick", () => {
    const ids = Array.from({ length: 20_000 }, (_, i) => `Day ${i % 365}`);
    const start = performance.now();
    for (let i = 0; i < ids.length; i++) chartKey(ids, i);
    expect(performance.now() - start).toBeLessThan(200);
    // A list that grows gets new keys.
    ids.push("Day 0");
    expect(chartKey(ids, ids.length - 1)).not.toBe(chartKey(ids, 0));
  });
});

describe("sankey", () => {
  const nodes = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
    { id: "t", label: "T" },
    { id: "p", label: "P" },
    { id: "l", label: "L" },
  ];
  const links = [
    { source: "a", target: "t", value: 60 },
    { source: "b", target: "t", value: 40 },
    { source: "t", target: "p", value: 70 },
    { source: "t", target: "l", value: 30 },
  ];

  it("names a link by its id or its ends", () => {
    expect(flowLinkId({ source: "a", target: "t", value: 1 })).toBe("a:t");
    expect(flowLinkId({ id: "x", source: "a", target: "t", value: 1 })).toBe("x");
  });

  it("drops bad links, merges unnamed repeats and breaks loops", () => {
    const data = sankeyClean(
      [...nodes, { id: "a", label: "Second A" }],
      [
        ...links,
        { source: "a", target: "t", value: 5 },
        { source: "a", target: "missing", value: 3 },
        { source: "p", target: "p", value: 3 },
        { source: "b", target: "p", value: 0 },
        { source: "b", target: "p", value: Number.NaN },
        { source: "p", target: "a", value: 9 },
      ],
    );
    expect(data.nodes.map((n) => n.label)).toEqual(["A", "B", "T", "P", "L"]);
    expect(data.links.find((l) => l.id === "a:t")?.value).toBe(65);
    expect(data.links.map((l) => l.id)).not.toContain("p:a");
    expect(data.dropped).toHaveLength(5);
  });

  it("lays nodes out in columns, sized to their value, in reading order", () => {
    const layout = sankeyLayout(sankeyClean(nodes, links), { width: 412, height: 200, nodeWidth: 12, nodePadding: 10 });
    expect(layout.columns).toBe(3);
    expect(layout.step).toBe(200);
    expect(layout.nodes.map((n) => [n.id, n.depth])).toEqual([
      ["a", 0],
      ["b", 0],
      ["t", 1],
      ["p", 2],
      ["l", 2],
    ]);
    const t = layout.nodes.find((n) => n.id === "t")!;
    expect(t).toMatchObject({ value: 100, inValue: 100, outValue: 100, x0: 200, x1: 212 });
    // The fullest columns fill the height: T alone, and A + B with one gap between them.
    expect(t.y1 - t.y0).toBeCloseTo(190, 5);
    for (const n of layout.nodes) {
      expect(n.y0).toBeGreaterThanOrEqual(-1e-9);
      expect(n.y1).toBeLessThanOrEqual(200 + 1e-9);
    }
    const tp = layout.links.find((l) => l.id === "t:p")!;
    expect(tp.share).toBeCloseTo(0.7, 5);
    expect(tp.path.startsWith("M212 ")).toBe(true);
  });

  it("returns nothing to draw without links or room", () => {
    expect(sankeyLayout(sankeyClean(nodes, []), { width: 400, height: 200, nodeWidth: 12, nodePadding: 10 }).nodes).toEqual([]);
    expect(sankeyLayout(sankeyClean(nodes, links), { width: 0, height: 200, nodeWidth: 12, nodePadding: 10 }).columns).toBe(0);
  });

  it("moves through the layout by key", () => {
    const layout = sankeyLayout(sankeyClean(nodes, links), { width: 412, height: 200, nodeWidth: 12, nodePadding: 10 });
    const at = (id: string) => layout.nodes.find((n) => n.id === id)!;
    const step = (id: string, key: string) => sankeyStep(layout.nodes, layout.columns, at(id), key)?.id;
    expect(step("a", "ArrowDown")).toBe("b");
    expect(step("a", "ArrowUp")).toBeUndefined();
    expect(step("a", "ArrowRight")).toBe("t");
    expect(step("t", "ArrowLeft")).toMatch(/^[ab]$/);
    expect(step("p", "ArrowRight")).toBeUndefined();
    expect(step("t", "Home")).toBe("a");
    expect(step("t", "End")).toBe("l");
  });
});

describe("bump", () => {
  it("keeps only whole positive ranks", () => {
    expect(bumpRanks([1, 0, -2, 2.5, null, undefined, 3], 8)).toEqual([1, null, null, null, null, null, 3, null]);
  });

  it("draws a curve that breaks at a missing rank", () => {
    expect(bumpPath([{ x: 0, y: 10 }, { x: 20, y: 30 }, null, { x: 60, y: 10 }])).toBe("M0 10C10 10 10 30 20 30M60 10");
    expect(bumpPath([null, null])).toBe("");
  });

  it("counts places gained toward first", () => {
    expect(bumpChange(4, 1)).toBe(3);
    expect(bumpChange(1, 2)).toBe(-1);
    expect(bumpChange(null, 2)).toBeNull();
  });
});

describe("composition", () => {
  it("turns each period into shares of 100%, and leaves incomplete ones out", () => {
    const columns = compositionColumns([{ values: [1, 3, 1, null, 0] }, { values: [1, 1, 3, 2, 0] }], 6);
    expect(columns.map((c) => c.valid)).toEqual([true, true, true, false, false, false]);
    expect(columns[1].shares).toEqual([75, 25]);
    expect(columns[1].offsets).toEqual([0, 75]);
    expect(columns[1].total).toBe(4);
    expect(columns[3]).toEqual({ valid: false, total: 0, shares: [0, 0], offsets: [0, 0] });
  });

  it("does not overflow on huge values", () => {
    const [column] = compositionColumns([{ values: [Number.MAX_VALUE] }, { values: [Number.MAX_VALUE] }], 1);
    expect(column.valid).toBe(true);
    expect(column.shares).toEqual([50, 50]);
  });

  it("draws an area per run of valid periods, and a block for a lone one", () => {
    const columns = compositionColumns([{ values: [1, 1, null, 1] }, { values: [1, 3, 1, 1] }], 4);
    const d = compositionArea(columns, 0, (i) => i * 10, (p) => 100 - p, (i) => [i * 10 - 4, i * 10 + 4]);
    expect(d).toBe("M0 50L10 75L10 100L0 100ZM26 100L26 50L34 50L34 100Z");
  });
});

describe("bracket", () => {
  const team = (name: string) => ({ team: name });
  const rounds: BracketShape<string>[] = [
    {
      matches: [
        { id: "s1", home: team("A"), away: team("B"), winner: "home" },
        { id: "s2", home: team("C"), away: team("D"), winner: "away" },
      ],
    },
    { matches: [{ id: "f", home: team("A"), away: team("D"), winner: "away" }] },
  ];

  it("centres each match on its two feeders, and spreads earlier rounds around the shown one", () => {
    expect(bracketCentres([4, 2, 1], 0, 100, 50)).toEqual([[50, 150, 250, 350], [100, 300], [200]]);
    expect(bracketCentres([4, 2, 1], 1, 100, 50)).toEqual([[25, 75, 125, 175], [50, 150], [100]]);
    expect(bracketCentres([2, 1], 5, 100, 50)).toEqual([[], []]);
  });

  it("follows the champion back to the rim", () => {
    expect([...bracketChampionPath(rounds)]).toEqual(["f", "s2", "s2-away"]);
    expect(bracketChampionPath([{ matches: [{ id: "f", home: team("A"), away: team("B") }] }]).size).toBe(0);
  });

  it("puts the final at the hub, rounds on rings and the first round's teams on the rim", () => {
    const wheel = bracketWheel(rounds, 760);
    expect(wheel.champion).toBe("D");
    expect(wheel.nodes.map((n) => [n.id, n.depth, n.team])).toEqual([
      ["f", 0, "D"],
      ["s1", 1, "A"],
      ["s2", 1, "D"],
      ["s1-home", 2, "A"],
      ["s1-away", 2, "B"],
      ["s2-home", 2, "C"],
      ["s2-away", 2, "D"],
    ]);
    const hub = wheel.nodes[0];
    expect([hub.x, hub.y, hub.r]).toEqual([380, 380, wheel.hub]);
    for (const n of wheel.nodes.slice(1)) {
      expect(Math.hypot(n.x - 380, n.y - 380)).toBeCloseTo((n.depth / 2) * wheel.outer, 1);
      expect(n.r).toBeLessThanOrEqual(wheel.hub);
    }
    expect(wheel.links.length).toBeGreaterThan(0);
    expect(bracketWheel([], 760).nodes).toEqual([]);
  });

  it("moves round the wheel by key", () => {
    const { nodes } = bracketWheel(rounds, 760);
    const at = (id: string) => nodes.find((n) => n.id === id)!;
    const step = (id: string, key: string) => bracketWheelStep(nodes, at(id), key)?.id;
    expect(step("f", "ArrowDown")).toBe("s1");
    expect(step("s1", "ArrowUp")).toBe("f");
    expect(step("f", "ArrowUp")).toBeUndefined();
    expect(step("s1", "ArrowRight")).toBe(step("s1", "ArrowLeft"));
    expect(step("s1-home", "Home")).toBe("f");
    const ring = nodes.filter((n) => n.depth === 2).sort((a, b) => a.angle - b.angle);
    expect(step(ring[ring.length - 1].id, "ArrowRight")).toBe(ring[0].id);
    expect(step(ring[0].id, "End")).toBe(ring[ring.length - 1].id);
  });
});

describe("seat map", () => {
  const cabin = seatCabin({
    columns: ["A", "B", "", "C", "D"],
    sections: [
      { from: 1, to: 2, type: "premium", price: 50 },
      { from: 3, to: 14 },
    ],
    exitRows: [3],
    skipRows: [13, 5, 6, 7, 8, 9, 10, 11, 12],
  });

  it("builds rows and seats, skipping the rows the airline skips", () => {
    expect(cabin.rows.map((r) => r.row)).toEqual([1, 2, 3, 4, 14]);
    expect(cabin.rows.map((r) => r.sectionStart)).toEqual([false, false, true, false, false]);
    expect(cabin.rows[2].exit).toBe(true);
    expect(cabin.rows[0].seats.map((s) => s?.id ?? null)).toEqual(["1A", "1B", null, "1C", "1D"]);
    expect(cabin.seats.get("1B")).toMatchObject({ position: "aisle", type: "premium", price: 50, col: 1, rowIndex: 0 });
    expect(cabin.seats.get("4D")).toMatchObject({ position: "window", type: "standard", price: 0 });
    expect(cabin.grid.flat()).toHaveLength(20);
  });

  it("moves between seats by key, across the aisle and through the rows", () => {
    const step = (id: string, key: string, ctrl = false) => seatStep(cabin.grid, cabin.seats.get(id)!, key, ctrl)?.id;
    expect(step("1B", "ArrowRight")).toBe("1C");
    expect(step("1D", "ArrowRight")).toBeUndefined();
    expect(step("1B", "ArrowDown")).toBe("2B");
    expect(step("1B", "ArrowUp")).toBeUndefined();
    expect(step("2C", "Home")).toBe("2A");
    expect(step("2C", "End")).toBe("2D");
    expect(step("2C", "Home", true)).toBe("1A");
    expect(step("2C", "End", true)).toBe("14D");
    expect(step("1A", "PageDown")).toBe("14A");
    expect(step("14A", "PageDown")).toBeUndefined();
    expect(step("14C", "PageUp")).toBe("1C");
    expect(step("1C", "Enter")).toBeUndefined();
  });
});
