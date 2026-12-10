/*!
 * Kiln · core · helpers for the blocks ported from Panelo UI (sign in, sign up, appearance settings, workspace
 * sidebar, planner calendar).
 * The painting is ported from Panelo UI (https://github.com/raycanvas-ai/paneloui),
 * components/panelo/blocks/login-pages/three/pointillism.ts @ e619cf0, and the date and tree helpers from
 * components/panelo/blocks/calendars/one/planner.tsx and sidebars/two/sidebar.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: one module shared by the blocks, typed for Kiln's props, week starts on Sunday or Monday,
 * and the painting reports its own size.
 */
"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/* ---------------------------------------------------------------------------------------------- */
/* State                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/**
 * A state pair that works controlled (`value` given) and uncontrolled (`initial`), and always reports changes to
 * `onChange`. `undefined` means "uncontrolled", so `null` is a real controlled value.
 */
export function useControllableState<T>(value: T | undefined, initial: T | (() => T), onChange?: (next: T) => void) {
  const [own, setOwn] = useState<T>(initial);
  const current = value !== undefined ? value : own;
  const set = (next: T) => {
    if (value === undefined) setOwn(next);
    if (!Object.is(next, current)) onChange?.(next);
  };
  return [current, set] as const;
}

/**
 * True while the element is narrower than `below` px (its own width, so a block reflows in a narrow column, not
 * only on a narrow window). Reads false before the first measurement, which matches the server render.
 */
export function useNarrowerThan(ref: RefObject<HTMLElement | null>, below: number) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) setNarrow(width < below);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, below]);
  return narrow;
}

/** A clock that ticks every `everyMs` after mount. `fixed` pins it (tests, screenshots). Null until mounted. */
export function useNow(fixed?: Date, everyMs = 30_000) {
  const [now, setNow] = useState<Date | null>(fixed ?? null);
  const fixedTime = fixed?.getTime();
  useEffect(() => {
    if (fixedTime !== undefined) {
      setNow(new Date(fixedTime));
      return;
    }
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(timer);
  }, [fixedTime, everyMs]);
  return now;
}

/** Calls the latest `handler` for `key` pressed outside a text field, without Ctrl, ⌘ or Alt. Off when `key` is false. */
export function useGlobalKey(key: string | false, handler: (event: KeyboardEvent) => void) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    if (!key) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== key || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      latest.current(event);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);
}

/* ---------------------------------------------------------------------------------------------- */
/* Text                                                                                           */
/* ---------------------------------------------------------------------------------------------- */

/** A plausible email address: something@something.tld, no spaces. The server still has the last word. */
export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** "Northwind Trading Co." → "northwind-trading-co", at most 32 characters, for a workspace URL. */
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/, "");

/** A six-digit hex colour with its #, upper case: "2c68f6" → "#2C68F6". Null when it isn't one. */
export function normalizeHex(value: string): string | null {
  const digits = value.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(digits))
    return `#${digits
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase()}`;
  return /^[0-9a-f]{6}$/i.test(digits) ? `#${digits.toUpperCase()}` : null;
}

/* ---------------------------------------------------------------------------------------------- */
/* Trees                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** Keeps the items whose label holds `query` (any case), and the parents that lead to them. */
export function filterTree<T extends { label: string; children?: T[] }>(items: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.flatMap((item) => {
    if (item.label.toLowerCase().includes(q)) return [item];
    const kids = item.children ? filterTree(item.children, q) : [];
    return kids.length ? [{ ...item, children: kids }] : [];
  });
}

/** Every id in a tree, depth first. */
export function treeIds<T extends { id: string; children?: T[] }>(items: T[]): string[] {
  return items.flatMap((item) => [item.id, ...(item.children ? treeIds(item.children) : [])]);
}

/** The ids of the items that lead to `id` (not including it), outermost first, or null when it isn't in the tree. */
export function treePath<T extends { id: string; children?: T[] }>(items: T[], id: string): string[] | null {
  for (const item of items) {
    if (item.id === id) return [];
    const below = item.children ? treePath(item.children, id) : null;
    if (below) return [item.id, ...below];
  }
  return null;
}

/* ---------------------------------------------------------------------------------------------- */
/* Dates                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
/** The first day of the week holding `d`: Sunday (0) or Monday (1). */
export const startOfWeek = (d: Date, weekStartsOn: 0 | 1 = 1) => addDays(startOfDay(d), -((d.getDay() - weekStartsOn + 7) % 7));
/** "2026-12-10", in local time: a stable key for a day. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The ISO 8601 week number (weeks start on Monday; week 1 holds the year's first Thursday). */
export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((+t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
}

/** The 42 days (six weeks) a month grid shows for the month holding `d`. */
export const monthGridDays = (d: Date, weekStartsOn: 0 | 1 = 1) => {
  const first = startOfWeek(new Date(d.getFullYear(), d.getMonth(), 1), weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
};

const fmt = (d: Date, options: Intl.DateTimeFormatOptions, locale = "en-US") => d.toLocaleString(locale, options);

/** "9:30 AM", or "09:30" with `hour24`. */
export const formatTime = (d: Date, hour24 = false) =>
  hour24 ? fmt(d, { hour: "2-digit", minute: "2-digit", hour12: false }) : fmt(d, { hour: "numeric", minute: "2-digit" });

/**
 * A time range the way people read it. Compact (for event blocks) shares the meridiem and drops ":00":
 * "10 – 11:30 AM", "11 AM – 1 PM". Full spells both ends: "10:00 AM – 11:30 AM".
 */
export function formatTimeRange(start: Date, end: Date, { hour24 = false, compact = false } = {}) {
  if (hour24) return `${formatTime(start, true)} – ${formatTime(end, true)}`;
  if (!compact) return `${formatTime(start)} – ${formatTime(end)}`;
  const part = (d: Date) => fmt(d, d.getMinutes() ? { hour: "numeric", minute: "2-digit" } : { hour: "numeric" });
  const a = part(start);
  const b = part(end);
  return start.getHours() < 12 === end.getHours() < 12 ? `${a.replace(/\s[AP]M$/, "")} – ${b}` : `${a} – ${b}`;
}

/** "30 min", "1 hr", "1 hr 30 min". */
export function formatDuration(start: Date, end: Date) {
  const m = Math.max(0, Math.round((+end - +start) / 60_000));
  const h = Math.floor(m / 60);
  return [h ? `${h} hr` : "", m % 60 ? `${m % 60} min` : ""].filter(Boolean).join(" ") || "0 min";
}

/** "Noon", "9 AM", "21:00". */
export const formatHour = (h: number, hour24 = false) =>
  hour24 ? `${String(h).padStart(2, "0")}:00` : h === 12 ? "Noon" : `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

/**
 * Side-by-side lanes for one day's overlapping events: each id gets its lane and how many lanes its cluster shares.
 * A cluster is a run of events that overlap one another, so an event only narrows while something overlaps it.
 */
export function eventLanes<T extends { id: string; start: Date; end: Date }>(events: T[]) {
  const sorted = [...events].sort((a, b) => +a.start - +b.start || +b.end - +a.end);
  const out = new Map<string, { lane: number; of: number }>();
  let cluster: T[] = [];
  let clusterEnd = 0;
  const flush = () => {
    const ends: number[] = [];
    const placed = cluster.map((e) => {
      let lane = ends.findIndex((end) => end <= +e.start);
      if (lane < 0) lane = ends.length;
      ends[lane] = +e.end;
      return [e.id, lane] as const;
    });
    for (const [id, lane] of placed) out.set(id, { lane, of: ends.length });
    cluster = [];
  };
  for (const e of sorted) {
    if (cluster.length && +e.start >= clusterEnd) flush();
    cluster.push(e);
    clusterEnd = Math.max(clusterEnd, +e.end);
  }
  if (cluster.length) flush();
  return out;
}

/** The event to flag as next: running now, or starting within `withinMinutes`. Earliest start first. */
export function nextUpEvent<T extends { start: Date; end: Date }>(events: T[], now: Date, withinMinutes = 60): T | undefined {
  return events
    .filter((e) => +e.end > +now && +e.start - +now <= withinMinutes * 60_000)
    .sort((a, b) => +a.start - +b.start)[0];
}

/* ---------------------------------------------------------------------------------------------- */
/* The painting                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

// A seeded pointillist landscape, painted dot by dot on a canvas. The scene is described in unit space (u across,
// v down), so one painter serves a tall card and a wide backdrop alike. Same seed, same painting. Its colours are the
// artwork itself, a fixed picture like a photo, so they stay literal and never follow the theme.

type RGB = readonly [number, number, number];
type Region = { colors: readonly RGB[]; accents: readonly RGB[] };

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const palette = (...h: string[]) => h.map(hex);

const REGIONS = {
  sky: { colors: palette("#f3d9c8", "#e7e3ef", "#cfe1ea", "#f6ead0", "#ead2d9"), accents: palette("#9fc3d9", "#f0b98f") },
  trees: { colors: palette("#2f5d3a", "#3f7a46", "#24482f", "#5b8f4e", "#356b41"), accents: palette("#3c5f8a", "#8fb35a") },
  meadow: { colors: palette("#c9d86a", "#a9c95a", "#e3d77a", "#8fbf5b", "#d6e08a"), accents: palette("#e9a45a", "#6fa3c0") },
  hill: { colors: palette("#1f4d34", "#2e6b43", "#3d7d4f", "#24543d", "#2a5d46"), accents: palette("#4a6fa5", "#7fb06a", "#a8c45a") },
  gold: { colors: palette("#e9d27a", "#f0dc8a", "#d9c060", "#e5c86a", "#cfd36e"), accents: palette("#7fae5a", "#d9963a", "#5f8fb5") },
  field: { colors: palette("#6fa85a", "#93c06a", "#4f8a4a", "#b9cf6a", "#7fb25e"), accents: palette("#e0a050", "#d9cf6a", "#4d79a8") },
  ground: { colors: palette("#2a4a2f", "#3b5f37", "#5a3e2a", "#22402c", "#4d6b35"), accents: palette("#c6633a", "#e0b24a", "#3f6aa0") },
  figure: { colors: palette("#1f2a44", "#2b3550", "#243045"), accents: palette("#3d4a6b") },
  hat: { colors: palette("#c58a3a", "#b5782f", "#d9a24a"), accents: palette("#8a5a2a") },
  shirt: { colors: palette("#3a5fa8", "#2f4f8f", "#4a72b8"), accents: palette("#1f2a44") },
} satisfies Record<string, Region>;

type RegionName = keyof typeof REGIONS;

/** Pale flecks scattered through every region: what makes pointillism glow. */
const HIGHLIGHTS = palette("#f6f1d6", "#eef3dc", "#f3e7d2", "#e4eef0");
/** The ground the dots sit on, shown before the first frame lands. */
const PAINTING_GROUND = "#4f6b3e";

const inEllipse = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;

/** An ellipse turned by `angle` radians: the big hill falls away to the right. */
const inTilted = (u: number, v: number, cu: number, cv: number, ru: number, rv: number, angle: number) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return inEllipse(cu + (u - cu) * cos + (v - cv) * sin, cv - (u - cu) * sin + (v - cv) * cos, cu, cv, ru, rv);
};

/** Cheap smooth noise in -1..1: a few crossed sines, enough to make edges wander like brushwork. */
const wobble = (u: number, v: number) => Math.sin(u * 13 + v * 7) * 0.5 + Math.sin(u * 29 - v * 17 + 1.3) * 0.3 + Math.sin(u * 61 + v * 43 + 2.1) * 0.2;

/** Which part of the scene a point belongs to, front to back. */
function regionAt(u0: number, v0: number): RegionName {
  // Figures first, on the true coordinates so they keep their shape. A walker on the hill path:
  if (inEllipse(u0, v0, 0.43, 0.44, 0.017, 0.015)) return "figure";
  if (u0 > 0.416 && u0 < 0.446 && v0 > 0.452 && v0 < 0.53 && Math.abs(u0 - 0.431) < 0.015 - (v0 - 0.452) * 0.05) return "figure";
  if (v0 >= 0.53 && v0 < 0.565 && (Math.abs(u0 - 0.424) < 0.005 || Math.abs(u0 - 0.438) < 0.005)) return "figure";
  // A picker in a straw hat, with a basket:
  if (inEllipse(u0, v0, 0.63, 0.705, 0.05, 0.011) || inEllipse(u0, v0, 0.63, 0.695, 0.022, 0.014)) return "hat";
  if (inEllipse(u0, v0, 0.63, 0.722, 0.017, 0.016)) return "figure";
  if (inEllipse(u0, v0, 0.63, 0.77, 0.038, 0.042)) return "shirt";
  if (inEllipse(u0, v0, 0.69, 0.8, 0.035, 0.022) && v0 > 0.79) return "hat";
  // A seated figure in the foreground, cropped by the left edge:
  if (inEllipse(u0, v0, 0.13, 0.735, 0.14, 0.018) || inEllipse(u0, v0, 0.13, 0.715, 0.06, 0.03)) return "hat";
  if (inEllipse(u0, v0, 0.14, 0.77, 0.045, 0.035)) return "figure";
  if (inEllipse(u0, v0, 0.08, 0.9, 0.13, 0.12)) return v0 > 0.86 && u0 < 0.05 ? "figure" : "shirt";

  // Everything else wanders: warp the point so no edge is a clean curve.
  const u = u0 + wobble(u0, v0) * 0.022;
  const v = v0 + wobble(v0 + 3, u0) * 0.018;

  if (v > 0.84 + 0.04 * Math.sin(u * 9 + 1)) return "ground";
  if (
    inEllipse(u, v, 0.12, 0.14, 0.075, 0.16) ||
    inEllipse(u, v, 0.4, 0.11, 0.06, 0.14) ||
    inEllipse(u, v, 0.63, 0.15, 0.08, 0.13) ||
    inEllipse(u, v, 0.9, 0.12, 0.09, 0.15) ||
    inEllipse(u, v, 0.27, 0.07, 0.04, 0.1)
  )
    return "trees";
  if (v < 0.11 + 0.03 * Math.sin(u * 7)) return "sky";
  if (inTilted(u, v, 0.34, 0.37, 0.5, 0.085, 0.2) || inEllipse(u, v, 0.86, 0.58, 0.2, 0.055)) return "hill";
  if (v < 0.33 + 0.05 * Math.sin(u * 4 + 1)) return "meadow";
  if (v < 0.56 + 0.05 * Math.sin(u * 5 + 2)) return "gold";
  return "field";
}

/** A small seeded random generator (mulberry32): the same seed always gives the same sequence. */
export function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PaintingDot {
  x: number;
  y: number;
  r: number;
  color: string;
}

/** The dots of the painting for a canvas of `width` × `height` px, in paint order. Pure, so it can be tested. */
export function paintingDots(width: number, height: number, dot: number, seed = 7): PaintingDot[] {
  const random = seededRandom(seed);
  // Stratified dots: one per cell, jittered, so the surface is covered evenly with no clumps.
  const step = dot * 1.55;
  const dots: PaintingDot[] = [];
  for (let pass = 0; pass < 2; pass++) {
    // Pass 0 lays a coarse, darker underpaint; pass 1 the bright dots on top.
    const s = pass === 0 ? step * 1.7 : step;
    const layer: PaintingDot[] = [];
    for (let y = 0; y < height + s; y += s) {
      for (let x = 0; x < width + s; x += s) {
        const px = x + (random() - 0.5) * s;
        const py = y + (random() - 0.5) * s;
        // Sampling slightly off the dot's own spot dithers every boundary, the way the brush overlaps.
        const spread = dot * 2.2;
        const region = REGIONS[regionAt((px + (random() - 0.5) * spread) / width, (py + (random() - 0.5) * spread) / height)];
        const roll = random();
        const pool = roll < 0.04 ? HIGHLIGHTS : roll < 0.15 ? region.accents : region.colors;
        const [r, g, b] = pool[Math.floor(random() * pool.length)];
        const shade = (pass === 0 ? 0.86 : 1.06) + (random() - 0.5) * 0.14;
        layer.push({
          x: px,
          y: py,
          r: (pass === 0 ? dot * 1.6 : dot) * (0.75 + random() * 0.5),
          color: `rgb(${Math.round(Math.min(255, r * shade))} ${Math.round(Math.min(255, g * shade))} ${Math.round(Math.min(255, b * shade))})`,
        });
      }
    }
    // Shuffle each layer so an animated paint sparkles in rather than wiping down.
    for (let i = layer.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [layer[i], layer[j]] = [layer[j], layer[i]];
    }
    dots.push(...layer);
  }
  return dots;
}

export interface PaintOptions {
  /** Dot radius in canvas pixels. */
  dot: number;
  seed?: number;
  /** Paint in frames (about 600 ms), as if it were being painted. Pass false under reduced motion. */
  animate?: boolean;
}

/** Paints the scene onto `canvas` at its current pixel size. Returns a function that cancels an animated paint. */
export function paintPointillism(canvas: HTMLCanvasElement, { dot, seed = 7, animate = false }: PaintOptions): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const { width, height } = canvas;
  const dots = paintingDots(width, height, dot, seed);
  ctx.fillStyle = PAINTING_GROUND;
  ctx.fillRect(0, 0, width, height);
  const draw = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      const d = dots[i];
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  if (!animate) {
    draw(0, dots.length);
    return () => {};
  }
  const perFrame = Math.ceil(dots.length / 36);
  let done = 0;
  let frame = requestAnimationFrame(function tick() {
    draw(done, Math.min(dots.length, done + perFrame));
    done += perFrame;
    if (done < dots.length) frame = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(frame);
}
