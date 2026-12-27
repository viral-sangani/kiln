/*!
 * Kiln · core · pixel mosaics, contribution years, rounded pies, link maps and hour grids
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/sales-data.ts @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/contribution-chart.tsx,
 * link-graph.tsx, pie-chart.tsx and activity-heatmap.tsx @ e619cf0. Copyright (c) 2026 Raycanvas.
 * Changed for Kiln: the pure layout of each, apart from its component, so they can be tested; a mosaic's peak column
 * reaches its value and stacks round their running totals, so series never drift apart; streaks and levels for any
 * range of days; a pie corner shrinks to fit a thin slice; a link map lays itself out when nodes come without places;
 * hour grids come from plain timestamped points for any range in the data; one morph hook for the two 3D views.
 */
"use client";

// The pure helpers behind Porcelain's Pixel chart, Contribution chart, Pie chart, Link graph and Hour heatmap, and the
// morph they share. Tested in packages/kiln/test/charts-cards.test.ts.

import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Shared                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

export const chartClamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const chartLerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Cubic ease in and out: slow off the mark, slow into place. */
export const chartEase = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** A deterministic 0..1 for an integer, so layouts come out the same on the server, the client and every reload. */
export function chartHash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Eases a value between 0 (flat) and 1 (3D) over `ms`, toward `on`. A reversal mid-flight covers only the distance
 * left, at the same speed, starting from where the morph is right now (read from the returned ref, never from state,
 * which can lag a frame). With `reduce`, it jumps straight to the end.
 */
export function useChartMorph(on: boolean, reduce: boolean, ms = 900) {
  const [t, setT] = useState(on ? 1 : 0);
  const now = useRef(on ? 1 : 0);
  useEffect(() => {
    const target = on ? 1 : 0;
    const apply = (v: number) => {
      now.current = v;
      setT(v);
    };
    const from = now.current;
    if (from === target) return;
    if (reduce || typeof requestAnimationFrame === "undefined") {
      apply(target);
      return;
    }
    const duration = ms * Math.abs(target - from);
    let frame = 0;
    let start = 0;
    const tick = (time: number) => {
      start ||= time;
      const k = chartClamp((time - start) / duration);
      apply(chartLerp(from, target, chartEase(k)));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, reduce, ms]);
  return [t, now] as const;
}

/** Round numbers for a value axis from zero: the top and the gridlines between, e.g. 57 in about 4 steps → 60 by 20s. */
export function chartNiceScale(max: number, count = 4): { top: number; ticks: number[] } {
  const raw = Math.max(max, 0) / Math.max(count, 1) || 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  const top = Math.max(step, Math.ceil(max / step - 1e-9) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= top + step * 1e-6; v += step) ticks.push(Number(v.toPrecision(12)));
  return { top: Number(top.toPrecision(12)), ticks };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Pixel chart                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Heights across one group's columns as a soft bell, scaled so the middle column carries the full value. */
export function pixelChartWeights(columns: number): number[] {
  const n = Math.max(1, Math.round(columns));
  const center = (n - 1) / 2;
  const raw = Array.from({ length: n }, (_, j) => 0.35 + 0.65 * (1 - Math.abs(j - center) / (center + 0.6)));
  const peak = Math.max(...raw);
  return raw.map((w) => w / peak);
}

export interface PixelChartColumn {
  /** The group (category) this column belongs to. */
  group: number;
  /** Squares filled from the bottom by each series and the ones below it: a running total, so rounding never drifts. */
  tops: number[];
}

/**
 * One group per category, each spread over `columns` columns of squares. `values[group][series]` are stacked bottom
 * up; a square is worth `unit`; no column grows past `rows`.
 */
export function pixelChartColumns(values: readonly (readonly number[])[], columns: number, rows: number, unit: number): PixelChartColumn[] {
  const weights = pixelChartWeights(columns);
  const per = unit > 0 ? unit : 1;
  return values.flatMap((group, g) =>
    weights.map((w) => {
      let sum = 0;
      const tops = group.map((v) => {
        sum += Number.isFinite(v) ? Math.max(0, v) : 0;
        return Math.min(rows, Math.max(0, Math.round((sum * w) / per)));
      });
      return { group: g, tops };
    }),
  );
}

/** An odd number of columns per group that keeps each square near `pitch` px wide, between 1 and 9. */
export function pixelChartColumnsFor(groupWidth: number, pitch = 10): number {
  const n = Math.max(1, Math.min(9, Math.round(groupWidth / pitch)));
  return n % 2 ? n : Math.max(1, n - 1);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Contribution chart                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------ */

export const CHART_DAY = 86_400_000;
/** "2026-12-08" → that day at 00:00 UTC, or NaN. */
export const chartUtcDay = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

export interface ContributionStreak {
  /** Days in a row with at least one. */
  length: number;
  /** Index of the first and last day of the streak. -1 when there is none. */
  from: number;
  to: number;
}

export interface ContributionModel {
  /** The first day shown, at 00:00 UTC. */
  start: number;
  /** One count per day from `start`. */
  counts: number[];
  /** 0 for none, then 1 to 4. */
  levels: number[];
  /** Upper bounds of levels one to three. */
  bounds: [number, number, number];
  /** Empty slots before the first day, so it lands on its weekday row. */
  lead: number;
  /** Week columns. */
  weeks: number;
  total: number;
  /** Index of the busiest day (the latest one when several tie). */
  busiest: number;
  longest: ContributionStreak;
  /** The streak that runs up to the last day; length 0 when the last day had none. */
  current: ContributionStreak;
}

/**
 * Lays a list of days out as weeks: from the data's first day (or `weeks` whole weeks ending with the week of `end`),
 * missing days counted as zero and repeated ones added up. Levels follow GitHub: zero, then the quartiles of the days
 * that have any, unless `thresholds` says otherwise.
 */
export function contributionModel(
  days: readonly { date: string; count: number }[],
  options: { weeks?: number; end?: string; weekStartsOn?: 0 | 1; thresholds?: [number, number, number] } = {},
): ContributionModel | null {
  const { weeks, end, weekStartsOn = 0, thresholds } = options;
  const dates = days.map((d) => chartUtcDay(d.date)).filter(Number.isFinite);
  const endAt = end ? chartUtcDay(end) : NaN;
  const last = Number.isFinite(endAt) ? endAt : dates.length ? Math.max(...dates) : NaN;
  if (!Number.isFinite(last)) return null;
  const lastLead = (new Date(last).getUTCDay() - weekStartsOn + 7) % 7;
  const start = weeks ? last - (lastLead + (Math.max(1, weeks) - 1) * 7) * CHART_DAY : Math.min(last, ...dates.filter((d) => d <= last));
  const length = Math.round((last - start) / CHART_DAY) + 1;
  const counts = new Array<number>(length).fill(0);
  for (const d of days) {
    const i = Math.round((chartUtcDay(d.date) - start) / CHART_DAY);
    if (i >= 0 && i < length && Number.isFinite(d.count)) counts[i] += Math.max(0, d.count);
  }
  const busy = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => busy[Math.floor(p * (busy.length - 1))] ?? 1;
  const bounds = thresholds ?? ([q(0.25), Math.max(q(0.5), q(0.25)), Math.max(q(0.75), q(0.5))] as [number, number, number]);
  const levels = counts.map((c) => (c <= 0 ? 0 : c <= bounds[0] ? 1 : c <= bounds[1] ? 2 : c <= bounds[2] ? 3 : 4));
  const lead = (new Date(start).getUTCDay() - weekStartsOn + 7) % 7;
  let busiest = 0;
  counts.forEach((c, i) => {
    if (c >= counts[busiest]) busiest = i;
  });
  let longest: ContributionStreak = { length: 0, from: -1, to: -1 };
  let run = 0;
  counts.forEach((c, i) => {
    run = c > 0 ? run + 1 : 0;
    if (run > longest.length) longest = { length: run, from: i - run + 1, to: i };
  });
  let tail = 0;
  for (let i = length - 1; i >= 0 && counts[i] > 0; i--) tail++;
  return {
    start,
    counts,
    levels,
    bounds,
    lead,
    weeks: Math.ceil((lead + length) / 7),
    total: counts.reduce((a, b) => a + b, 0),
    busiest,
    longest,
    current: tail ? { length: tail, from: length - tail, to: length - 1 } : { length: 0, from: -1, to: -1 },
  };
}

const COS30 = Math.cos(Math.PI / 6);
/** Isometric projection: the week runs down-right, the weekday down-left, height straight up. In cell units × `cell`. */
export function contributionIso(x: number, y: number, z: number, cell: number): readonly [number, number] {
  return [(x - y) * COS30 * cell, (x + y) * 0.5 * cell - z * cell] as const;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Pie chart                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface PieWedgeGeometry {
  /** The square drawing's side. */
  size: number;
  /** Outer radius, rounded corners included. */
  radius: number;
  /** Corner radius; a thin slice gets a smaller one, so it never swells past its neighbours. */
  round: number;
  /** Space between slices. */
  gap: number;
}

/** A point at `angle` (0 at twelve o'clock, clockwise) and `distance` from the centre, rounded to 0.01. */
export const pieAt = (size: number, angle: number, distance: number) =>
  [Math.round((size / 2 + distance * Math.sin(angle)) * 100) / 100, Math.round((size / 2 - distance * Math.cos(angle)) * 100) / 100] as const;

/**
 * The wedge from `start` to `end` (radians), drawn inset so a same-colour stroke of twice `round` with round joins
 * grows it back: every corner, the centre too, comes out rounded and the gaps stay an even width. Returns the path and
 * the corner radius it was drawn for (pass that to the stroke).
 */
export function pieWedge(start: number, end: number, g: PieWedgeGeometry): { d: string; round: number } {
  const sweep = end - start;
  const c = g.size / 2;
  if (sweep >= 2 * Math.PI - 1e-6) {
    const r = g.radius - g.round;
    return { d: `M${c},${c - r}A${r},${r} 0 1 1 ${c},${c + r}A${r},${r} 0 1 1 ${c},${c - r}Z`, round: g.round };
  }
  const half = Math.sin(Math.min(sweep, Math.PI) / 2);
  // The largest circle that fits the slice; its corners must stay inside it, gap included.
  const fits = (g.radius * half) / (1 + half);
  const round = Math.max(0.5, Math.min(g.round, fits - g.gap / 2 - 0.5));
  const inset = round + g.gap / 2;
  const r = g.radius - round;
  const apex = pieAt(g.size, start + sweep / 2, Math.min(r * 0.9, inset / Math.sin(Math.min(sweep, 2 * Math.PI - 1e-6) / 2)));
  const trim = Math.asin(Math.min(1, inset / r));
  if (sweep - 2 * trim <= 0) return { d: "", round };
  const a = pieAt(g.size, start + trim, r);
  const b = pieAt(g.size, end - trim, r);
  const large = sweep - 2 * trim > Math.PI ? 1 : 0;
  const f = (v: number) => Math.round(v * 100) / 100;
  return { d: `M${f(apex[0])},${f(apex[1])}L${f(a[0])},${f(a[1])}A${f(r)},${f(r)} 0 ${large} 1 ${f(b[0])},${f(b[1])}Z`, round };
}

/**
 * Ink shares for slices by size: the largest gets the most ink. Steps skip the middle band (39 to 57%) where neither
 * ink nor panel text would read on the slice, so every label keeps 4.5:1 in Light and Dark: panel-coloured text from
 * 58% up, ink text at 38% and under. Returns percent of ink in an oklab mix of ink and panel.
 */
export function pieShades(values: readonly number[]): number[] {
  const n = values.length;
  const rank = [...values.keys()].sort((a, b) => values[b] - values[a] || a - b);
  const shades = new Array<number>(n).fill(0);
  rank.forEach((i, r) => {
    const step = r / Math.max(1, n - 1);
    let mix = Math.round(86 - step * 70);
    if (mix > 38 && mix < 58) mix = mix < 48 ? 38 : 58;
    shades[i] = mix;
  });
  return shades;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Link graph                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface LinkGraphPlace {
  x: number;
  y: number;
  z: number;
}

export interface LinkGraphLayoutNode {
  id: string;
  hub?: boolean;
  x?: number;
  y?: number;
  z?: number;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * Places every node that has no `x` and `y`, in a unit space about −1 to 1: the first hub in the middle, the other hubs
 * on a ring, each site in a sunflower around the hub it links to first, and sites with no hub link on an outer ring.
 * Depth (`z`) is a small deterministic scatter, so the 3D view has volume. Nodes that come with places keep them.
 */
export function linkGraphLayout(nodes: readonly LinkGraphLayoutNode[], links: readonly { source: string; target: string }[]): LinkGraphPlace[] {
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  const degree = new Array<number>(nodes.length).fill(0);
  for (const l of links) {
    const a = index.get(l.source);
    const b = index.get(l.target);
    if (a === undefined || b === undefined || a === b) continue;
    degree[a]++;
    degree[b]++;
  }
  let hubs = nodes.map((n, i) => (n.hub ? i : -1)).filter((i) => i >= 0);
  if (!hubs.length && nodes.length) {
    hubs = [...nodes.keys()]
      .filter((i) => degree[i] >= 3)
      .sort((a, b) => degree[b] - degree[a] || a - b)
      .slice(0, 8);
  }
  const isHub = new Set(hubs);
  const hubPlace = new Map<number, LinkGraphPlace>();
  hubs.forEach((h, k) => {
    if (k === 0) hubPlace.set(h, { x: 0, y: 0, z: 0 });
    else {
      const angle = -Math.PI / 2 + ((k - 1) / Math.max(1, hubs.length - 1)) * Math.PI * 2;
      hubPlace.set(h, { x: Math.cos(angle) * 0.52, y: Math.sin(angle) * 0.48, z: (chartHash(h * 7 + 3) - 0.5) * 0.9 });
    }
  });
  // Each site joins the first hub it links with.
  const owner = new Array<number>(nodes.length).fill(-1);
  for (const l of links) {
    const a = index.get(l.source);
    const b = index.get(l.target);
    if (a === undefined || b === undefined || a === b) continue;
    if (isHub.has(b) && !isHub.has(a) && owner[a] < 0) owner[a] = b;
    if (isHub.has(a) && !isHub.has(b) && owner[b] < 0) owner[b] = a;
  }
  const members = new Map<number, number[]>();
  owner.forEach((h, i) => {
    if (h >= 0) members.set(h, [...(members.get(h) ?? []), i]);
  });
  const loose = nodes.map((_, i) => i).filter((i) => !isHub.has(i) && owner[i] < 0);
  const places: LinkGraphPlace[] = nodes.map(() => ({ x: 0, y: 0, z: 0 }));
  for (const [h, place] of hubPlace) places[h] = place;
  for (const [h, list] of members) {
    const hub = hubPlace.get(h)!;
    const centre = hubs[0] === h;
    const spread = Math.min(centre ? 0.36 : 0.24, 0.05 + 0.03 * Math.sqrt(list.length));
    const turn = chartHash(h + 11) * Math.PI * 2;
    list.forEach((i, k) => {
      const r = spread * Math.sqrt((k + 0.5) / list.length);
      const a = turn + k * GOLDEN;
      places[i] = { x: hub.x + Math.cos(a) * r, y: hub.y + Math.sin(a) * r * 0.92, z: hub.z + (chartHash(i * 13 + 5) - 0.5) * (centre ? 0.7 : 0.32) };
    });
  }
  loose.forEach((i, k) => {
    const a = (k / Math.max(1, loose.length)) * Math.PI * 2 + (chartHash(i * 3 + 1) - 0.5) * 0.05;
    const r = 0.84 + chartHash(i * 5 + 2) * 0.14;
    places[i] = { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.94, z: (chartHash(i * 17 + 7) - 0.5) * 1.3 };
  });
  return nodes.map((n, i) => (Number.isFinite(n.x) && Number.isFinite(n.y) ? { x: n.x!, y: n.y!, z: Number.isFinite(n.z) ? n.z! : places[i].z } : places[i]));
}

export interface LinkGraphCamera {
  /** Turn about the vertical axis and tilt, in radians, added to the 3D view's opening angle. */
  yaw: number;
  pitch: number;
  zoom: number;
  /** Pan in drawing units. */
  panX: number;
  panY: number;
}

export const LINK_GRAPH_HOME: LinkGraphCamera = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };

/**
 * A unit-space point in a `width` × `height` drawing. `t` lifts depth and blends in the 3D turn and perspective: at 0
 * the map is flat and `z` is ignored. Rounded to 0.01, so the server and the browser agree to the pixel.
 */
export function linkGraphProject(p: LinkGraphPlace, t: number, cam: LinkGraphCamera, width: number, height: number, scale: number) {
  const yaw = t * (0.62 + cam.yaw);
  const pitch = t * (-0.42 + cam.pitch);
  const z = p.z * t;
  const x1 = p.x * Math.cos(yaw) - z * Math.sin(yaw);
  const z1 = p.x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = p.y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = p.y * Math.sin(pitch) + z1 * Math.cos(pitch);
  const f = 1 / (1 + (z2 / 3.2) * t);
  const round = (v: number) => Math.round(v * 100) / 100;
  return { x: round(width / 2 + x1 * f * scale * cam.zoom + cam.panX), y: round(height / 2 + y2 * f * scale * cam.zoom + cam.panY), depth: z2, f };
}

/** Zooms by `factor` (clamped between 0.6 and 4) about the drawing point (`vx`, `vy`), which stays where it is. */
export function linkGraphZoom(cam: LinkGraphCamera, factor: number, vx: number, vy: number, width: number, height: number): LinkGraphCamera {
  const zoom = chartClamp(cam.zoom * factor, 0.6, 4);
  const k = zoom / cam.zoom;
  return { ...cam, zoom, panX: vx - width / 2 - (vx - width / 2 - cam.panX) * k, panY: vy - height / 2 - (vy - height / 2 - cam.panY) * k };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Hour heatmap                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------ */

export type HourHeatmapPeriod = "day" | "week" | "month" | "year";

export const CHART_HOUR = 3_600_000;
/** "2026-12-08T14:30" (or a full ISO string) → milliseconds; a time with no zone is read as UTC wall-clock time. */
export const chartUtcTime = (iso: string) => Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso.length <= 10 ? `${iso}T00:00` : iso}Z`);

export interface HourHeatmapData {
  /** Sum of the values in each time slot (key: the slot's start), each hour and each day. */
  slots: Map<number, number>;
  hours: Map<number, number>;
  days: Map<number, number>;
  /** Earliest and latest point. NaN when there are none. */
  first: number;
  last: number;
  /** Earliest and latest hour of the day with a point, 0 to 23. */
  minHour: number;
  maxHour: number;
  /** Some point falls inside an hour, so a day can be split into slots. */
  subHour: boolean;
}

/** Adds the points up by slot (`slotMinutes`), hour and day. Points that are not finite are skipped. */
export function hourHeatmapData(points: readonly { time: string; value: number }[], slotMinutes = 10): HourHeatmapData {
  const slots = new Map<number, number>();
  const hours = new Map<number, number>();
  const days = new Map<number, number>();
  const slot = Math.max(1, slotMinutes) * 60_000;
  let first = Infinity;
  let last = -Infinity;
  let minHour = 24;
  let maxHour = -1;
  let subHour = false;
  const add = (map: Map<number, number>, key: number, v: number) => map.set(key, (map.get(key) ?? 0) + v);
  for (const p of points) {
    const t = chartUtcTime(p.time);
    if (!Number.isFinite(t) || !Number.isFinite(p.value)) continue;
    first = Math.min(first, t);
    last = Math.max(last, t);
    const hour = new Date(t).getUTCHours();
    minHour = Math.min(minHour, hour);
    maxHour = Math.max(maxHour, hour);
    if (t % CHART_HOUR !== 0) subHour = true;
    add(slots, t - (t % slot), p.value);
    add(hours, t - (t % CHART_HOUR), p.value);
    add(days, t - (t % CHART_DAY), p.value);
  }
  return {
    slots,
    hours,
    days,
    first: Number.isFinite(first) ? first : NaN,
    last: Number.isFinite(last) ? last : NaN,
    minHour: maxHour < 0 ? 0 : minHour,
    maxHour: maxHour < 0 ? 23 : maxHour,
    subHour,
  };
}

/** The start of the week holding `t` (UTC), on Sunday (0) or Monday (1). */
export const chartWeekStart = (t: number, weekStartsOn: 0 | 1) => {
  const day = t - (t % CHART_DAY);
  return day - ((new Date(day).getUTCDay() - weekStartsOn + 7) % 7) * CHART_DAY;
};

/**
 * The ranges a period can show for the data, oldest first, as their start times: each day, each run of `weekDays` days
 * (on week boundaries), each calendar month or each year between the first and the last point.
 */
export function hourHeatmapRanges(data: HourHeatmapData, period: HourHeatmapPeriod, weekStartsOn: 0 | 1 = 1, weekDays = 14): number[] {
  if (!Number.isFinite(data.first)) return [];
  const out: number[] = [];
  const first = new Date(data.first);
  if (period === "day") {
    for (let t = data.first - (data.first % CHART_DAY); t <= data.last; t += CHART_DAY) out.push(t);
  } else if (period === "week") {
    for (let t = chartWeekStart(data.first, weekStartsOn); t <= data.last; t += weekDays * CHART_DAY) out.push(t);
  } else if (period === "month") {
    for (let y = first.getUTCFullYear(), m = first.getUTCMonth(); ; m++) {
      const t = Date.UTC(y, m, 1);
      if (t > data.last) break;
      out.push(t);
    }
  } else {
    for (let y = first.getUTCFullYear(); Date.UTC(y, 0, 1) <= data.last; y++) out.push(Date.UTC(y, 0, 1));
  }
  return out;
}

export interface HourHeatmapCell {
  /** The cell's start time; NaN for a blank slot that only keeps the weekdays lined up. */
  start: number;
  /** The sum for the cell, or null when no point falls in it. */
  value: number | null;
  /** The cell comes after the one holding `now`. */
  forecast: boolean;
}

export interface HourHeatmapMatrix {
  /** What each row and column holds: an hour, a ten-minute slot, a day or a week, as its start time. */
  rows: number[];
  cols: number[];
  /** What a row or column is: "hour", "slot", "day", "weekday" or "week". */
  rowKind: "hour" | "week" | "weekday";
  colKind: "slot" | "day" | "weekday" | "week";
  cells: HourHeatmapCell[][];
  /** Largest value in the matrix (at least 1). */
  max: number;
  /** Width ÷ height of a cell, and limits on the row height in px, for laying it out. */
  ratio: number;
  minRow: number;
  maxRow: number;
  /** Columns narrower than this scroll sideways (px). */
  minCol: number;
}

/**
 * The grid for one range of one period:
 * - day: hours down, `slotMinutes` slots across;
 * - week: hours down, `weekDays` days across;
 * - month: weeks down, weekdays across, a cell per day;
 * - year: weekdays down, weeks across, a cell per day.
 * Hours run from `hours[0]` to `hours[1]` (inclusive). Days outside a month or year keep their place as blanks.
 */
export function hourHeatmapMatrix(
  data: HourHeatmapData,
  period: HourHeatmapPeriod,
  start: number,
  options: { hours?: [number, number]; now?: number; weekStartsOn?: 0 | 1; weekDays?: number; slotMinutes?: number } = {},
): HourHeatmapMatrix {
  const { weekStartsOn = 1, weekDays = 14, slotMinutes = 10 } = options;
  const [h0, h1] = options.hours ?? [data.minHour, data.maxHour];
  const hourList = Array.from({ length: Math.max(1, h1 - h0 + 1) }, (_, i) => h0 + i);
  const now = options.now ?? NaN;
  const after = (t: number, size: number) => Number.isFinite(now) && t > now - (((now % size) + size) % size);
  const read = (map: Map<number, number>, t: number) => (map.has(t) ? map.get(t)! : null);
  const day0 = start - (start % CHART_DAY);
  let m: Omit<HourHeatmapMatrix, "max">;
  if (period === "day") {
    const slot = Math.max(1, slotMinutes) * 60_000;
    const cols = Array.from({ length: Math.max(1, Math.round(CHART_HOUR / slot)) }, (_, i) => i * slot);
    const rows = hourList.map((h) => day0 + h * CHART_HOUR);
    m = {
      rows,
      cols,
      rowKind: "hour",
      colKind: "slot",
      cells: rows.map((r) => cols.map((c) => ({ start: r + c, value: read(data.slots, r + c), forecast: after(r + c, slot) }))),
      ratio: 2.6,
      minRow: 18,
      maxRow: 36,
      minCol: 0,
    };
  } else if (period === "week") {
    const cols = Array.from({ length: Math.max(1, weekDays) }, (_, i) => day0 + i * CHART_DAY);
    m = {
      rows: hourList.map((h) => h * CHART_HOUR),
      cols,
      rowKind: "hour",
      colKind: "day",
      cells: hourList.map((h) => cols.map((d) => ({ start: d + h * CHART_HOUR, value: read(data.hours, d + h * CHART_HOUR), forecast: after(d + h * CHART_HOUR, CHART_HOUR) }))),
      ratio: 1.7,
      minRow: 16,
      maxRow: 34,
      minCol: 0,
    };
  } else {
    const first = new Date(day0);
    const end = period === "month" ? Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1) : Date.UTC(first.getUTCFullYear() + 1, 0, 1);
    const week0 = chartWeekStart(day0, weekStartsOn);
    const weeks = Math.ceil((end - week0) / (7 * CHART_DAY));
    const cell = (t: number): HourHeatmapCell => (t < day0 || t >= end ? { start: NaN, value: null, forecast: false } : { start: t, value: read(data.days, t), forecast: after(t, CHART_DAY) });
    const weekList = Array.from({ length: weeks }, (_, w) => week0 + w * 7 * CHART_DAY);
    const weekdays = Array.from({ length: 7 }, (_, d) => d);
    if (period === "month") {
      m = {
        rows: weekList,
        cols: weekdays,
        rowKind: "week",
        colKind: "weekday",
        cells: weekList.map((w) => weekdays.map((d) => cell(w + d * CHART_DAY))),
        ratio: 2.4,
        minRow: 22,
        maxRow: 48,
        minCol: 0,
      };
    } else {
      m = {
        rows: weekdays,
        cols: weekList,
        rowKind: "weekday",
        colKind: "week",
        cells: weekdays.map((d) => weekList.map((w) => cell(w + d * CHART_DAY))),
        ratio: 1,
        minRow: 11,
        maxRow: 20,
        minCol: 11,
      };
    }
  }
  const max = Math.max(1, ...m.cells.flat().map((c) => c.value ?? 0));
  return { ...m, max };
}
