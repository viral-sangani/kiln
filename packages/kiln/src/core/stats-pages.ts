/*!
 * Kiln · core · helpers for the stats and workforce blocks ported from Panelo UI (Social overview, Social dashboard,
 * Workforce showcase, Workforce command).
 * The gauge geometry, heatmap levels and land map are ported from Panelo UI (https://github.com/raycanvas-ai/paneloui),
 * components/panelo/blocks/stats/two/charts.tsx, parts.tsx and data.ts @ e619cf0, and the command filter from
 * components/panelo/blocks/elements/two/index.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: pure functions shared by the blocks and tested on their own; the map takes any Mercator box; the
 * week follows weekStartsOn; CSV downloads carry a byte order mark.
 */

// Pure functions, no React. Tested in packages/kiln/test/stats-pages.test.ts.

/* ---------------------------------------------------------------------------------------------- */
/* Numbers and dates                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** A whole count with its sign: 6148 → "+6,148", -1942 → "−1,942", 0 → "0". Uses a true minus sign. */
export function signedCount(value: number, locale = "en-US"): string {
  const n = Math.round(value);
  const digits = Math.abs(n).toLocaleString(locale);
  return n > 0 ? `+${digits}` : n < 0 ? `−${digits}` : digits;
}

/** The seven days of the week that holds `day`, starting on Sunday (0) or Monday (1). */
export function weekDays(day: Date, weekStartsOn: 0 | 1 = 1): Date[] {
  const back = (day.getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: 7 }, (_, i) => new Date(day.getFullYear(), day.getMonth(), day.getDate() - back + i));
}

/** Items that share a start time, in time order: posts at 10:00 together, then those at 14:00. */
export function groupByTime<T extends { at: Date }>(items: readonly T[]): { at: Date; items: T[] }[] {
  const sorted = [...items].sort((a, b) => +a.at - +b.at);
  const groups: { at: Date; items: T[] }[] = [];
  for (const item of sorted) {
    const last = groups[groups.length - 1];
    if (last && +last.at === +item.at) last.items.push(item);
    else groups.push({ at: item.at, items: [item] });
  }
  return groups;
}

/** Saves text as a file in the browser, e.g. a CSV export. CSV gets a byte order mark so spreadsheets read UTF-8. */
export function downloadText(text: string, fileName: string, type = "text/csv;charset=utf-8"): void {
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return;
  const bom = type.startsWith("text/csv") ? "﻿" : "";
  const url = URL.createObjectURL(new Blob([bom, text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------------------------------------------------------------------------------------- */
/* Heatmap                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

/** The [row, column] of the largest value in a grid; the first one wins a tie. [0, 0] for an empty grid. */
export function peakCell(values: readonly (readonly number[])[]): [number, number] {
  let peak: [number, number] = [0, 0];
  let best = -Infinity;
  values.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v > best) {
        best = v;
        peak = [r, c];
      }
    }),
  );
  return peak;
}

/**
 * One of five levels (0 to 4) for a value between `min` and `max`, so a heatmap reads as steps rather than a wash.
 * The steps are uneven, as in Panelo: most cells sit on the palest level and only the busiest reach the top.
 */
export function heatLevel(value: number, min: number, max: number): 0 | 1 | 2 | 3 | 4 {
  const t = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  return t < 0.42 ? 0 : t < 0.6 ? 1 : t < 0.74 ? 2 : t < 0.87 ? 3 : 4;
}

/* ---------------------------------------------------------------------------------------------- */
/* Segmented gauge                                                                                */
/* ---------------------------------------------------------------------------------------------- */

const polar = (radius: number, deg: number) => [radius * Math.cos((deg * Math.PI) / 180), -radius * Math.sin((deg * Math.PI) / 180)] as const;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/**
 * An SVG path for a band of an arc gauge, from angle `from` clockwise to angle `to` (degrees, counter-clockwise from
 * the right, so 196 → -16 sweeps over the top). `outer` and `inner` are the radii. The band is inset by half of
 * `round`, so stroking it with `round` as the stroke width (and round joins) gives it soft corners at its true size.
 * Empty when the band is too short to draw.
 */
export function gaugeBand(from: number, to: number, outer: number, inner: number, round = 0): string {
  const inset = (round / 2 / ((outer + inner) / 2)) * (180 / Math.PI);
  const s = from - inset;
  const e = to + inset;
  if (s <= e) return "";
  const big = s - e > 180 ? 1 : 0;
  const ro = outer - round / 2;
  const ri = inner + round / 2;
  const [x0, y0] = polar(ro, s).map(r3);
  const [x1, y1] = polar(ro, e).map(r3);
  const [x2, y2] = polar(ri, e).map(r3);
  const [x3, y3] = polar(ri, s).map(r3);
  return `M${x0} ${y0}A${ro} ${ro} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${ri} ${ri} 0 ${big} 0 ${x3} ${y3}Z`;
}

/**
 * Splits an arc of `sweep` degrees, starting at `start`, among `parts` in order, against a scale of
 * max(goal, total). Returns each part's angles and what is left of the goal (null once the goal is met).
 */
export function gaugeSegments<T extends { value: number }>(
  parts: readonly T[],
  goal: number,
  start: number,
  sweep: number,
): { segments: (T & { from: number; to: number })[]; rest: { from: number; to: number } | null } {
  const total = parts.reduce((n, p) => n + Math.max(0, p.value), 0);
  const scale = Math.max(goal, total) || 1;
  let at = start;
  const segments = parts.map((p) => {
    const span = (Math.max(0, p.value) / scale) * sweep;
    const seg = { ...p, from: at, to: at - span };
    at -= span;
    return seg;
  });
  return { segments, rest: total < goal ? { from: at, to: start - sweep } : null };
}

/* ---------------------------------------------------------------------------------------------- */
/* Land map                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/**
 * Land on a 64 × 39 Mercator grid from 82°N to 56°S, one hex row per line (a set bit is land). Rasterised by Panelo
 * from public-domain 1:110m land polygons.
 */
export const WORLD_GRID = {
  cols: 64,
  top: 82,
  bottom: -56,
  rows: [
    "0001fff800000000",
    "0001fffc28000000",
    "0001eff830804000",
    "0003fff838004000",
    "0003dff820002000",
    "0018cff80020f040",
    "003103f00020f000",
    "003203f00041fe00",
    "003fe3f0004fffe0",
    "1efdf1f01c0ffffd",
    "9fffd1e01e7fffff",
    "ffffbbcc3fffffff",
    "1fff11886fffffff",
    "1ffe30006ffffffc",
    "00ff38016fffff88",
    "007fbc013fffff98",
    "007ffc01ffffff80",
    "003ff801ffffffc0",
    "003ff001f9ffff40",
    "003fe0031ffffe00",
    "001fc001c3fffd80",
    "000fc003fffffc00",
    "000e0007ffbff800",
    "00068007ffe6e000",
    "00008007ff847000",
    "00003807ff820000",
    "00003e007f006800",
    "00003f803e002d80",
    "00003fc03e001040",
    "00003f803e800140",
    "00001f803c8007c0",
    "00001f003c800fe0",
    "00001e001c000fe0",
    "00001e0018000ce0",
    "00001c0000000041",
    "0000180000000002",
    "0000300000000000",
    "0000300000000000",
    "0000100000000000",
  ],
} as const;

/** Rows of the grid left out at the top (the high Arctic), so the map sits in a shorter box. */
export const WORLD_SKIP = 2;
/** Rows the map draws. */
export const WORLD_ROWS = WORLD_GRID.rows.length - WORLD_SKIP;

/** One path for every land cell: a zero-length segment per cell, drawn as dots with a round-capped stroke. */
export function worldDotsPath(): string {
  return WORLD_GRID.rows
    .slice(WORLD_SKIP)
    .map((hex, row) => {
      let d = "";
      for (let half = 0; half < 2; half++) {
        const bits = parseInt(hex.slice(half * 8, half * 8 + 8), 16);
        for (let b = 0; b < 32; b++) if (bits & (1 << (31 - b))) d += `M${half * 32 + b + 0.5} ${row + 0.5}h0`;
      }
      return d;
    })
    .join("");
}

const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/**
 * Where a latitude and longitude land on the map, in grid cells (x from the left, y from the top). Rounded, so the
 * server and the browser, whose Math.log can differ in the last digit, agree when hydrating.
 */
export function worldPlace(lat: number, lon: number): { x: number; y: number } {
  const cell = (2 * Math.PI) / WORLD_GRID.cols;
  return { x: r3(((lon + 180) / 360) * WORLD_GRID.cols), y: r3((merc(WORLD_GRID.top) - merc(lat)) / cell - WORLD_SKIP) };
}

/* ---------------------------------------------------------------------------------------------- */
/* Command list                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

/**
 * Keeps the items whose label or description holds every word of `query` (any case, any order), and drops groups
 * left empty. An empty query keeps everything.
 */
export function filterCommandGroups<I extends { label: string; description?: string }, G extends { items: I[] }>(groups: readonly G[], query: string): G[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...groups];
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => words.every((w) => `${item.label} ${item.description ?? ""}`.toLowerCase().includes(w))) }))
    .filter((group) => group.items.length > 0);
}
