// The pure helpers in src/core/charts-cards.ts, behind the Pixel chart, Contribution chart, Pie chart, Link graph and
// Hour heatmap.
import { describe, expect, it } from "vitest";
import {
  CHART_DAY,
  CHART_HOUR,
  LINK_GRAPH_HOME,
  chartNiceScale,
  chartUtcTime,
  chartWeekStart,
  contributionModel,
  hourHeatmapData,
  hourHeatmapMatrix,
  hourHeatmapRanges,
  linkGraphLayout,
  linkGraphProject,
  linkGraphZoom,
  pieShades,
  pieWedge,
  pixelChartColumns,
  pixelChartColumnsFor,
  pixelChartWeights,
} from "../src/core/charts-cards";

describe("chartNiceScale", () => {
  it("rounds the top up to a nice step and lists the ticks from zero", () => {
    expect(chartNiceScale(57, 4)).toEqual({ top: 60, ticks: [0, 20, 40, 60] });
    expect(chartNiceScale(1000, 4)).toEqual({ top: 1000, ticks: [0, 250, 500, 750, 1000] });
    expect(chartNiceScale(0.9, 3).top).toBeCloseTo(1);
  });

  it("still gives a scale for nothing", () => {
    expect(chartNiceScale(0, 4)).toEqual({ top: 1, ticks: [0, 1] });
  });
});

describe("pixel chart", () => {
  it("weighs a group's columns as a bell with the middle at full height", () => {
    const w = pixelChartWeights(5);
    expect(w[2]).toBe(1);
    expect(w[0]).toBeLessThan(w[1]);
    expect(w[0]).toBeCloseTo(w[4]);
    expect(pixelChartWeights(1)).toEqual([1]);
  });

  it("stacks each series as a running total of squares, capped at the rows", () => {
    const cols = pixelChartColumns([[30, 20], [0, 400]], 1, 24, 10);
    expect(cols).toEqual([
      { group: 0, tops: [3, 5] },
      { group: 1, tops: [0, 24] },
    ]);
    expect(pixelChartColumns([[NaN, -4, 10]], 1, 10, 1)[0].tops).toEqual([0, 0, 10]);
  });

  it("fits an odd number of columns to a group, between one and nine", () => {
    expect(pixelChartColumnsFor(50)).toBe(5);
    expect(pixelChartColumnsFor(40)).toBe(3);
    expect(pixelChartColumnsFor(4)).toBe(1);
    expect(pixelChartColumnsFor(500)).toBe(9);
  });
});

describe("contributionModel", () => {
  const days = [
    { date: "2026-12-05", count: 3 },
    { date: "2026-12-10", count: 2 },
    { date: "2026-12-11", count: 5 },
    { date: "2026-12-11", count: 1 },
    { date: "2026-12-12", count: 1 },
  ];

  it("lays the data's range out on weekday rows, adding repeated days up", () => {
    const m = contributionModel(days)!;
    expect(m.start).toBe(Date.UTC(2026, 11, 5));
    expect(m.counts).toEqual([3, 0, 0, 0, 0, 2, 6, 1]);
    expect(m.lead).toBe(6); // Dec 5, 2026 is a Saturday
    expect(m.weeks).toBe(2);
    expect(m.total).toBe(12);
  });

  it("finds the busiest day and the streaks", () => {
    const m = contributionModel(days)!;
    expect(m.busiest).toBe(6);
    expect(m.longest).toEqual({ length: 3, from: 5, to: 7 });
    expect(m.current).toEqual({ length: 3, from: 5, to: 7 });
    const broken = contributionModel([...days, { date: "2026-12-13", count: 0 }])!;
    expect(broken.current).toEqual({ length: 0, from: -1, to: -1 });
  });

  it("shows whole weeks up to `end`, Monday first when asked, with levels from the quartiles or thresholds", () => {
    const m = contributionModel(days, { weeks: 2, end: "2026-12-13", weekStartsOn: 1 })!;
    expect(m.start).toBe(Date.UTC(2026, 10, 30));
    expect(m.counts).toHaveLength(14);
    expect(m.lead).toBe(0);
    expect(contributionModel(days)!.levels).toEqual([3, 0, 0, 0, 0, 2, 4, 1]);
    expect(contributionModel(days, { thresholds: [1, 2, 3] })!.levels).toEqual([3, 0, 0, 0, 0, 2, 4, 1]);
    expect(contributionModel(days, { thresholds: [5, 6, 7] })!.levels).toEqual([1, 0, 0, 0, 0, 1, 2, 1]);
  });

  it("returns null with nothing to place", () => {
    expect(contributionModel([])).toBeNull();
  });
});

describe("pie chart", () => {
  const g = { size: 200, radius: 92, round: 10, gap: 6 };

  it("draws a whole circle for one slice and nothing for a sliver too thin to show", () => {
    expect(pieWedge(0, 2 * Math.PI, g).d).toMatch(/^M100,18A82,82 /);
    expect(pieWedge(0, 0.001, g).d).toBe("");
  });

  it("shrinks the corner radius to fit a thin slice", () => {
    const wide = pieWedge(0, Math.PI, g);
    const thin = pieWedge(0, 0.3, g);
    expect(wide.round).toBe(10);
    expect(thin.round).toBeLessThan(10);
    expect(thin.d).toMatch(/^M[\d.]+,[\d.]+L/);
  });

  it("shades the largest slice darkest and skips the band where no label reads", () => {
    const shades = pieShades([10, 50, 30, 20, 40]);
    expect(shades[1]).toBe(86);
    expect(shades[0]).toBe(16);
    expect(shades.every((s) => s <= 38 || s >= 58)).toBe(true);
    expect(pieShades([5])).toEqual([86]);
  });
});

describe("link graph", () => {
  const nodes = [{ id: "a", hub: true }, { id: "b", hub: true }, { id: "c" }, { id: "d" }, { id: "e" }, { id: "f", x: 0.5, y: -0.5 }];
  const links = [
    { source: "a", target: "c" },
    { source: "b", target: "d" },
    { source: "a", target: "b" },
  ];

  it("puts the first hub in the middle, the others on a ring, sites near their hub and loose ones outside", () => {
    const places = linkGraphLayout(nodes, links);
    expect(places[0]).toEqual({ x: 0, y: 0, z: 0 });
    expect(Math.hypot(places[1].x, places[1].y)).toBeGreaterThan(0.4);
    expect(Math.hypot(places[2].x - places[0].x, places[2].y - places[0].y)).toBeLessThan(0.4);
    expect(Math.hypot(places[3].x - places[1].x, places[3].y - places[1].y)).toBeLessThan(0.3);
    expect(Math.hypot(places[4].x, places[4].y)).toBeGreaterThan(0.75);
    expect(places[5].x).toBe(0.5);
    expect(places[5].y).toBe(-0.5);
    expect(linkGraphLayout(nodes, links)).toEqual(places);
  });

  it("picks hubs by degree when none are flagged", () => {
    const star = linkGraphLayout(
      [{ id: "x" }, { id: "y" }, { id: "z" }, { id: "w" }],
      ["y", "z", "w"].map((t) => ({ source: "x", target: t })),
    );
    expect(star[0]).toEqual({ x: 0, y: 0, z: 0 });
  });

  it("projects flat in the map view and keeps the zoom point still, within limits", () => {
    const p = linkGraphProject({ x: 0.5, y: 0.25, z: 1 }, 0, LINK_GRAPH_HOME, 1000, 680, 330);
    expect(p.x).toBeCloseTo(500 + 0.5 * 330);
    expect(p.y).toBeCloseTo(340 + 0.25 * 330);
    const zoomed = linkGraphZoom(LINK_GRAPH_HOME, 2, 700, 340, 1000, 680);
    expect(zoomed.zoom).toBe(2);
    expect(zoomed.panX).toBe(-200);
    expect(linkGraphZoom(LINK_GRAPH_HOME, 100, 500, 340, 1000, 680).zoom).toBe(4);
    expect(linkGraphZoom(LINK_GRAPH_HOME, 0.01, 500, 340, 1000, 680).zoom).toBe(0.6);
  });
});

describe("hour heatmap", () => {
  const points = [
    { time: "2026-12-07T09:00", value: 4 },
    { time: "2026-12-07T09:20", value: 2 },
    { time: "2026-12-12T15:00", value: 7 },
    { time: "2026-12-14T08:00", value: 1 },
    { time: "bad", value: 3 },
  ];

  it("reads times without a zone as UTC wall clock", () => {
    expect(chartUtcTime("2026-12-07T09:00")).toBe(Date.UTC(2026, 11, 7, 9));
    expect(chartUtcTime("2026-12-07")).toBe(Date.UTC(2026, 11, 7));
    expect(chartUtcTime("2026-12-07T09:00+01:00")).toBe(Date.UTC(2026, 11, 7, 8));
  });

  it("adds points up by slot, hour and day, and notices data inside an hour", () => {
    const d = hourHeatmapData(points);
    expect(d.hours.get(Date.UTC(2026, 11, 7, 9))).toBe(6);
    expect(d.slots.get(Date.UTC(2026, 11, 7, 9, 20))).toBe(2);
    expect(d.days.get(Date.UTC(2026, 11, 7))).toBe(6);
    expect([d.minHour, d.maxHour]).toEqual([8, 15]);
    expect(d.subHour).toBe(true);
    expect(hourHeatmapData(points.filter((p) => p.time !== "2026-12-07T09:20")).subHour).toBe(false);
  });

  it("lists the ranges each period can show", () => {
    const d = hourHeatmapData(points);
    expect(chartWeekStart(Date.UTC(2026, 11, 12, 15), 1)).toBe(Date.UTC(2026, 11, 7));
    expect(chartWeekStart(Date.UTC(2026, 11, 12, 15), 0)).toBe(Date.UTC(2026, 11, 6));
    expect(hourHeatmapRanges(d, "day")).toHaveLength(8);
    expect(hourHeatmapRanges(d, "week", 1, 7)).toEqual([Date.UTC(2026, 11, 7), Date.UTC(2026, 11, 14)]);
    expect(hourHeatmapRanges(d, "week", 1, 14)).toEqual([Date.UTC(2026, 11, 7)]);
    expect(hourHeatmapRanges(d, "month")).toEqual([Date.UTC(2026, 11, 1)]);
    expect(hourHeatmapRanges(d, "year")).toEqual([Date.UTC(2026, 0, 1)]);
    expect(hourHeatmapRanges(hourHeatmapData([]), "week")).toEqual([]);
  });

  it("builds a week of hours, marking the cells after now as forecast", () => {
    const d = hourHeatmapData(points);
    const m = hourHeatmapMatrix(d, "week", Date.UTC(2026, 11, 7), { hours: [9, 15], now: Date.UTC(2026, 11, 12, 15, 40), weekDays: 7 });
    expect([m.rowKind, m.colKind, m.rows.length, m.cols.length]).toEqual(["hour", "day", 7, 7]);
    expect(m.cells[0][0]).toEqual({ start: Date.UTC(2026, 11, 7, 9), value: 6, forecast: false });
    expect(m.cells[6][5]).toEqual({ start: Date.UTC(2026, 11, 12, 15), value: 7, forecast: false });
    expect(m.cells[6][6].forecast).toBe(true);
    expect(m.cells[0][1].value).toBeNull();
    expect(m.max).toBe(7);
  });

  it("builds a day of slots, a month of weeks and a year of weekdays, with blanks outside", () => {
    const d = hourHeatmapData(points);
    const day = hourHeatmapMatrix(d, "day", Date.UTC(2026, 11, 7), { hours: [9, 9] });
    expect(day.cols).toHaveLength(6);
    expect(day.cells[0].map((c) => c.value)).toEqual([4, null, 2, null, null, null]);
    const month = hourHeatmapMatrix(d, "month", Date.UTC(2026, 11, 1));
    expect([month.rowKind, month.colKind, month.rows.length]).toEqual(["week", "weekday", 5]);
    expect(Number.isNaN(month.cells[0][0].start)).toBe(true); // Monday, November 30
    expect(month.cells[0][1].start).toBe(Date.UTC(2026, 11, 1));
    expect(month.cells.flat().filter((c) => Number.isFinite(c.start))).toHaveLength(31);
    const year = hourHeatmapMatrix(d, "year", Date.UTC(2026, 0, 1));
    expect([year.rowKind, year.colKind, year.rows.length, year.cols.length]).toEqual(["weekday", "week", 7, 53]);
    expect(year.cells.flat().filter((c) => Number.isFinite(c.start))).toHaveLength(365);
    expect(CHART_DAY / CHART_HOUR).toBe(24);
  });
});
