/*!
 * Kiln · core · helpers for the auth and empty-state blocks
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/sign-in/sign-in.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/login-centered/login-centered.tsx,
 * registry/blocks/signup-form/signup-form.tsx, registry/blocks/empty-states/empty-states.tsx and
 * registry/blocks/empty-states/empty-states-art.ts @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Also from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/login-pages/three/index.tsx
 * @ e619cf0. Copyright (c) 2026 Raycanvas.
 * Changed for Kiln: one copy of the step height glide, the resend countdown and its rolling clock, the drawn check,
 * the email checks and the painted canvas for every block that had its own; a task runner for handlers that may
 * return a promise; Kiln's springs, durations and easings; no Tailwind classes, since core is not a Tailwind source
 * (the clock and the check use inline styles and SVG attributes only).
 */
"use client";

// Shared by Porcelain's Sign in steps, Passkey login, Sign up card, Painted login and Empty scenes blocks. The pure
// parts are tested in packages/kiln/test/auth-states.test.ts.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type Transition, type Variants } from "motion/react";
import { durations, easings, springs } from "./motion.js";
import { isThenable } from "./buttons.js";
import { looksLikeEmail, paintPointillism } from "./panelo-blocks.js";

/* ---------------------------------------------------------------------------------------------- */
/* Email and names                                                                                */
/* ---------------------------------------------------------------------------------------------- */

/** Why an email address can't be used yet, or "" when it looks right. The server still has the last word. */
export function authEmailError(value: string): string {
  if (!value.trim()) return "Enter your email address.";
  return looksLikeEmail(value) ? "" : "Enter a full address, like name@example.com.";
}

/** Common domain typos and what was meant. */
const DOMAIN_FIXES: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.co": "gmail.com",
  "hotmial.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.co": "outlook.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "yaho.com": "yahoo.com",
};

/** The address with a common domain typo fixed ("ana@gmial.com" → "ana@gmail.com"), or "" when there is nothing to fix. */
export function authEmailFix(value: string): string {
  const [local, domain, extra] = value.trim().toLowerCase().split("@");
  return local && domain && extra === undefined && DOMAIN_FIXES[domain] ? `${local}@${DOMAIN_FIXES[domain]}` : "";
}

/** A display name guessed from an address, for a greeting: "mira.chen@example.com" → "Mira Chen". */
export function authNameFromEmail(email: string): string {
  const parts = (email.trim().toLowerCase().split("@")[0] ?? "").split(/[._+-]+/).filter((part) => /[a-z]/.test(part));
  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join(" ");
}

/** The first word of a name, for "Welcome back, Mira". */
export const authFirstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** A countdown as a clock: 75 → "1:15", 9 → "0:09". */
export const authClock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The message a rejected handler gave (an Error's message or a string), or the fallback. */
export function authErrorMessage(reason: unknown, fallback = "Something went wrong. Try again."): string {
  if (reason instanceof Error && reason.message) return reason.message;
  return typeof reason === "string" && reason ? reason : fallback;
}

/* ---------------------------------------------------------------------------------------------- */
/* Running handlers                                                                               */
/* ---------------------------------------------------------------------------------------------- */

/**
 * Runs a caller's handler that may return a promise. A plain return calls `done` at once; a promise marks `key` busy
 * until it settles, then calls `done` with its value or `fail` with its rejection. `cancel` (or a newer task, or
 * unmounting) drops whatever an older task resolves to, so a cancelled passkey prompt can't sign anyone in later.
 */
export function useAuthTask<K extends string>() {
  const [busy, setBusy] = useState<K | null>(null);
  const latest = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      latest.current++;
    };
  }, []);

  const start = useCallback(<T,>(key: K, task: () => T | PromiseLike<T>, done: (value: T) => void, fail?: (reason: unknown) => void) => {
    const id = ++latest.current;
    let result: T | PromiseLike<T>;
    try {
      result = task();
    } catch (reason) {
      setBusy(null);
      fail?.(reason);
      return;
    }
    if (!isThenable(result)) {
      setBusy(null);
      done(result as T);
      return;
    }
    setBusy(key);
    Promise.resolve(result).then(
      (value) => {
        if (!alive.current || id !== latest.current) return;
        setBusy(null);
        done(value);
      },
      (reason: unknown) => {
        if (!alive.current || id !== latest.current) return;
        setBusy(null);
        fail?.(reason);
      },
    );
  }, []);

  const cancel = useCallback(() => {
    latest.current++;
    setBusy(null);
  }, []);

  return { busy, start, cancel } as const;
}

/** Seconds left before a new code can be sent. It counts down while `running` and `restart` starts it again. */
export function useAuthCountdown(seconds: number, running: boolean) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (!running || left <= 0) return;
    const timer = window.setTimeout(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [running, left]);
  const restart = useCallback(() => setLeft(seconds), [seconds]);
  return [left, restart] as const;
}

/**
 * A card that follows its content's height on a spring while its step (`view`) changes, and stays `auto` otherwise, so
 * a field message opens without lag. Put `height` on a clipping motion.div and `track` on the box inside it.
 */
export function useAuthStepHeight(view: string, reduce: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | "auto">("auto");
  const measured = useRef(0);
  const gliding = useRef(false);
  const last = useRef(view);
  const glide = useCallback(
    (to: number) => {
      gliding.current = true;
      animate(height, to, {
        ...springs.glide,
        onComplete: () => {
          gliding.current = false;
          height.jump("auto");
        },
      });
    },
    [height],
  );
  useEffect(() => {
    const node = track.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      measured.current = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      if (gliding.current) glide(measured.current);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [glide]);
  useLayoutEffect(() => {
    if (last.current === view) return;
    last.current = view;
    const current = height.get();
    const from = typeof current === "number" ? current : measured.current;
    const to = track.current?.offsetHeight ?? 0;
    if (reduce || !from || !to) {
      gliding.current = false;
      height.jump("auto");
      return;
    }
    if (current === "auto") height.jump(from);
    glide(to);
  }, [view, reduce, height, glide]);
  return { track, height };
}

/* ---------------------------------------------------------------------------------------------- */
/* Small pictures                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

/** Each digit rolls down while the clock counts down, and back up when a new code restarts it. */
const roll: Variants = {
  enter: (direction: number) => ({ opacity: 0, y: `${-0.7 * direction}em`, filter: "blur(2px)" }),
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: (direction: number) => ({ opacity: 0, y: `${0.7 * direction}em`, filter: "blur(2px)" }),
};

/** A countdown clock ("0:24") whose digits roll as they change. Decorative: give its button a name that says the time. */
export function AuthRollingTime({ seconds, reduce }: { seconds: number; reduce: boolean }) {
  const [shown, setShown] = useState({ seconds, direction: 1 });
  if (shown.seconds !== seconds) setShown({ seconds, direction: seconds < shown.seconds ? 1 : -1 });
  const transition: Transition = reduce ? { duration: 0 } : { y: springs.snap, opacity: { duration: durations.fast }, filter: { duration: durations.fast } };
  return (
    <span aria-hidden style={{ display: "inline-flex", fontVariantNumeric: "tabular-nums" }}>
      {authClock(seconds)
        .split("")
        .map((character, index) => (
          <span key={index} style={{ position: "relative", display: "inline-flex", justifyContent: "center" }}>
            <AnimatePresence initial={false} mode="popLayout" custom={shown.direction}>
              <motion.span
                key={character}
                custom={shown.direction}
                variants={roll}
                initial="enter"
                animate="center"
                exit="exit"
                transition={transition}
                style={{ display: "inline-block" }}
              >
                {character}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
    </span>
  );
}

/** A circle that draws itself, then a check inside it. Takes the text colour (e.g. text-positive). Decorative. */
export function AuthSuccessMark({ reduce, size = 48 }: { reduce: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden style={{ display: "block", overflow: "visible" }}>
      <g transform="rotate(-90 24 24)">
        <motion.circle
          cx="24"
          cy="24"
          r="22.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ pathLength: { duration: durations.slow + 0.1, ease: easings.inOut, delay: 0.12 }, opacity: { duration: durations.instant, delay: 0.12 } }}
        />
      </g>
      <motion.path
        d="M15.5 24.5l5.5 5.5 11.5-12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ pathLength: { duration: durations.base, ease: easings.out, delay: 0.4 }, opacity: { duration: durations.instant, delay: 0.4 } }}
      />
    </svg>
  );
}

/**
 * Paints the generated pointillist landscape (core/panelo-blocks.ts) on a canvas. Without `size` it fits the canvas's
 * box, crisp at any pixel ratio and repainted on resize, and `animate` paints the first frame in dot by dot. With
 * `size` it paints once at that size for CSS to stretch, which is all a blurred backdrop needs.
 */
export function usePaintedCanvas(ref: RefObject<HTMLCanvasElement | null>, { dot, animate: moving = false, size }: { dot: number; animate?: boolean; size?: readonly [number, number] }) {
  const [fixedW, fixedH] = size ?? [0, 0];
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (fixedW && fixedH) {
      canvas.width = fixedW;
      canvas.height = fixedH;
      return paintPointillism(canvas, { dot });
    }
    if (typeof ResizeObserver === "undefined") return;
    let cancel = () => {};
    let first = true;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(entry.contentRect.width * dpr);
      const h = Math.round(entry.contentRect.height * dpr);
      if (!w || !h || (w === canvas.width && h === canvas.height && !first)) return;
      cancel();
      canvas.width = w;
      canvas.height = h;
      // Only the first paint goes in dot by dot; a resize just repaints.
      cancel = paintPointillism(canvas, { dot: dot * dpr, animate: moving && first });
      first = false;
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancel();
    };
  }, [ref, dot, moving, fixedW, fixedH]);
}

/* ---------------------------------------------------------------------------------------------- */
/* Empty scenes: the drawing                                                                      */
/* ---------------------------------------------------------------------------------------------- */

// Every scene is drawn from the same ten primitives, in the same paint order: two back tiles, one morphing body, four
// front tiles, two line accents and one two-stroke mark. A scene only moves them. Tiles are rounded rectangles
// described by centre, size, radius, rotation and skew, so a circle can become a panel. The body, lines and mark are
// equal-count point lists, sampled clockwise from the top left, so any outline can become any other.

export type EmptySceneId = "search" | "offline" | "inbox" | "map";
export type EmptyScenePhase = "idle" | "loading" | "done";
export type EmptySceneKind = "tile" | "body" | "stroke" | "mark";
/** The colour role of a shape; the block maps each to token utilities. */
export type EmptySceneTone =
  | "outline"
  | "tuck"
  | "slot"
  | "query"
  | "bar"
  | "back"
  | "shade"
  | "dot"
  | "ink"
  | "muted"
  | "subtle"
  | "accent"
  | "success"
  | "warning";
/** `geo` springs as one vector; `fx` holds opacity and how much of a stroke is drawn. */
export type EmptyScenePrim = { kind: EmptySceneKind; geo: number[]; fx: [number, number]; tone: EmptySceneTone; redraw: boolean };
export type EmptySceneFrame = { prims: EmptyScenePrim[]; label: string };

export const EMPTY_SCENE_KINDS: EmptySceneKind[] = ["tile", "tile", "body", "tile", "tile", "tile", "tile", "stroke", "stroke", "mark"];
export const EMPTY_SCENE_VIEW = { width: 320, height: 216 } as const;

type Pt = readonly [number, number];
type Seg = { len: number; at: (t: number) => Pt };

const N = 176;
const K = 40;
const M = 12;
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

const seg = (a: Pt, b: Pt): Seg => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return { len: Math.hypot(dx, dy), at: (t) => [a[0] + dx * t, a[1] + dy * t] };
};

/** Arcs always run clockwise on screen, from `from` to `to` in radians. */
function arc(c: Pt, r: number, from: number, to: number): Seg {
  let end = to;
  while (end < from - 1e-9) end += TAU;
  const span = end - from;
  return { len: span * r, at: (t) => [c[0] + r * Math.cos(from + span * t), c[1] + r * Math.sin(from + span * t)] };
}
const arcDeg = (c: Pt, r: number, from: number, to: number) => arc(c, r, from * RAD, to * RAD);
const polar = (c: Pt, r: number, deg: number): Pt => [c[0] + r * Math.cos(deg * RAD), c[1] + r * Math.sin(deg * RAD)];

const chain = (points: Pt[], closed = false) => {
  const segs: Seg[] = [];
  for (let i = 0; i < (closed ? points.length : points.length - 1); i++) segs.push(seg(points[i]!, points[(i + 1) % points.length]!));
  return segs;
};

/** A Catmull-Rom curve through the points, walked by arc length. */
function curve(points: Pt[]): Seg {
  const dense: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    for (let s = 0; s < 16; s++) {
      const t = s / 16;
      const t2 = t * t;
      const t3 = t2 * t;
      const axis = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
      dense.push([axis(0), axis(1)]);
    }
  }
  dense.push(points[points.length - 1]!);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1]! + Math.hypot(dense[i]![0] - dense[i - 1]![0], dense[i]![1] - dense[i - 1]![1]));
  const len = cum[cum.length - 1]!;
  return {
    len,
    at: (t) => {
      const goal = t * len;
      let i = 1;
      while (i < cum.length - 1 && cum[i]! < goal) i++;
      const a = dense[i - 1]!;
      const b = dense[i]!;
      const u = (goal - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    },
  };
}

/** Shares `n` points between segments by length. Every segment starts on a point, so sharp corners survive the resample. */
function allot(lens: number[], n: number) {
  const total = lens.reduce((sum, len) => sum + len, 0);
  if (total < 1e-6) return lens.map((_, i) => (i === 0 ? n : 0));
  const exact = lens.map((len) => (len / total) * n);
  const counts = exact.map((value, i) => (lens[i]! > 1e-6 ? Math.max(1, Math.floor(value)) : 0));
  let sum = counts.reduce((a, b) => a + b, 0);
  while (sum < n) {
    let best = -1;
    for (let i = 0; i < counts.length; i++) if (lens[i]! > 1e-6 && (best < 0 || exact[i]! - counts[i]! > exact[best]! - counts[best]!)) best = i;
    counts[best]!++;
    sum++;
  }
  while (sum > n) {
    let best = -1;
    for (let i = 0; i < counts.length; i++) if (counts[i]! > 1 && (best < 0 || counts[i]! - exact[i]! > counts[best]! - exact[best]!)) best = i;
    counts[best]!--;
    sum--;
  }
  return counts;
}

function sample(segs: Seg[], n: number, open: boolean) {
  const counts = allot(
    segs.map((s) => s.len),
    open ? n - 1 : n,
  );
  const out: number[] = [];
  segs.forEach((s, i) => {
    for (let j = 0; j < counts[i]!; j++) {
      const [x, y] = s.at(j / counts[i]!);
      out.push(x, y);
    }
  });
  if (open) {
    const [x, y] = segs[segs.length - 1]!.at(1);
    out.push(x, y);
  }
  return out;
}

function rrect(x: number, y: number, w: number, h: number, radius: number | [number, number, number, number]): Seg[] {
  const [tl, tr, br, bl] = typeof radius === "number" ? [radius, radius, radius, radius] : radius;
  return [
    seg([x + tl, y], [x + w - tr, y]),
    arcDeg([x + w - tr, y + tr], tr, -90, 0),
    seg([x + w, y + tr], [x + w, y + h - br]),
    arcDeg([x + w - br, y + h - br], br, 0, 90),
    seg([x + w - br, y + h], [x + bl, y + h]),
    arcDeg([x + bl, y + h - bl], bl, 90, 180),
    seg([x, y + h - bl], [x, y + tl]),
    arcDeg([x + tl, y + tl], tl, 180, 270),
  ];
}

/** A cloud is a row of overlapping circles on a flat base; the outline walks each circle's exposed top between neighbours. */
function cloud(lobes: { c: Pt; r: number }[], base: number): Seg[] {
  const meet = (a: { c: Pt; r: number }, b: { c: Pt; r: number }): Pt => {
    const dx = b.c[0] - a.c[0];
    const dy = b.c[1] - a.c[1];
    const d = Math.hypot(dx, dy);
    const along = (a.r * a.r - b.r * b.r + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, a.r * a.r - along * along));
    const mx = a.c[0] + (along * dx) / d;
    const my = a.c[1] + (along * dy) / d;
    const p: Pt = [mx + (h * dy) / d, my - (h * dx) / d];
    const q: Pt = [mx - (h * dy) / d, my + (h * dx) / d];
    return p[1] < q[1] ? p : q;
  };
  const angle = (c: Pt, p: Pt) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const joins = lobes.slice(1).map((lobe, i) => meet(lobes[i]!, lobe));
  const first = lobes[0]!;
  const last = lobes[lobes.length - 1]!;
  const segs = [arc(first.c, first.r, -Math.PI / 2, angle(first.c, joins[0]!))];
  for (let i = 1; i < lobes.length - 1; i++) {
    const lobe = lobes[i]!;
    segs.push(arc(lobe.c, lobe.r, angle(lobe.c, joins[i - 1]!), angle(lobe.c, joins[i]!)));
  }
  segs.push(arc(last.c, last.r, angle(last.c, joins[joins.length - 1]!), Math.PI / 2));
  segs.push(seg([last.c[0], base], [first.c[0], base]));
  segs.push(arc(first.c, first.r, Math.PI / 2, Math.PI * 1.5));
  return segs;
}

type TileOptions = { rot?: number; skew?: number; z?: number; o?: number };
const tile = (cx: number, cy: number, w: number, h: number, r: number, tone: EmptySceneTone, { rot = 0, skew = 0, z = 1, o = 1 }: TileOptions = {}): EmptyScenePrim => ({
  kind: "tile",
  geo: [cx, cy, w, h, r, rot, skew, z],
  fx: [o, 1],
  tone,
  redraw: false,
});
const box = (x: number, y: number, w: number, h: number, r: number, tone: EmptySceneTone, options?: TileOptions) => tile(x + w / 2, y + h / 2, w, h, r, tone, options);
const disc = (c: Pt, r: number, tone: EmptySceneTone, options?: TileOptions) => tile(c[0], c[1], r * 2, r * 2, r, tone, options);
/** Shapes a scene does not need shrink into a point inside something that stays, and fade on the way. */
const park = (c: Pt, z: number) => tile(c[0], c[1], 4, 4, 2, "tuck", { z, o: 0 });
const body = (segs: Seg[], z: number): EmptyScenePrim => ({ kind: "body", geo: [...sample(segs, N, false), z], fx: [1, 1], tone: "outline", redraw: false });

type StrokeOptions = { dash?: number; z?: number; z1?: number; o?: number; draw?: number; redraw?: boolean };
const line = (segs: Seg[], tone: EmptySceneTone, { dash = 0, z = 1, z1 = z, o = 1, draw = 1, redraw = false }: StrokeOptions = {}): EmptyScenePrim => ({
  kind: "stroke",
  geo: [...sample(segs, K, true), dash, z, z1],
  fx: [o, draw],
  tone,
  redraw,
});
const rest = (p: Pt, z: number) => line([seg(p, p)], "ink", { z, o: 0, draw: 0 });
const mark = ([a, b]: [Seg[], Seg[]], tone: EmptySceneTone, { z = 1, o = 1, draw = 1, redraw = true }: StrokeOptions = {}): EmptyScenePrim => ({
  kind: "mark",
  geo: [...sample(a, M, true), ...sample(b, M, true), 0, z, z],
  fx: [o, draw],
  tone,
  redraw,
});

const check = (c: Pt, s: number): [Seg[], Seg[]] => {
  const a: Pt = [c[0] - 0.42 * s, c[1] + 0.02 * s];
  const b: Pt = [c[0] - 0.12 * s, c[1] + 0.32 * s];
  const e: Pt = [c[0] + 0.44 * s, c[1] - 0.3 * s];
  return [[seg(a, b)], [seg(b, e)]];
};
const cross = (c: Pt, h: number): [Seg[], Seg[]] => [[seg([c[0] - h, c[1] - h], [c[0] + h, c[1] + h])], [seg([c[0] + h, c[1] - h], [c[0] - h, c[1] + h])]];
const slashes = (c: Pt): [Seg[], Seg[]] => [[seg([c[0] - 10, c[1] + 5], [c[0] - 2, c[1] - 5])], [seg([c[0] + 2, c[1] + 5], [c[0] + 10, c[1] - 5])]];
const glare = (c: Pt, r: number): [Seg[], Seg[]] => [[arcDeg(c, r, 196, 236)], [arcDeg(c, r, 248, 256)]];

function searchScene(phase: EmptyScenePhase): EmptySceneFrame {
  const card = body(rrect(58, 36, 172, 132, 18), 0.6);
  const tucked = [tile(144, 102, 96, 58, 14, "tuck", { z: 0.3 }), tile(144, 102, 120, 76, 16, "tuck", { z: 0.3 })];
  if (phase !== "done") {
    const lens: Pt = [196, 118];
    return {
      label: "A magnifying glass over three empty result rows",
      prims: [
        ...tucked,
        card,
        box(78, 64, 132, 20, 8, "slot", { z: 0.6 }),
        box(78, 92, 132, 20, 8, "slot", { z: 0.6 }),
        box(78, 120, 132, 20, 8, "slot", { z: 0.6 }),
        disc(lens, 30, "outline", { z: 1.6 }),
        line([seg(polar(lens, 30, 45), [244, 166])], "ink", { z: 1.6 }),
        rest([244, 166], 1.6),
        mark(glare(lens, 20), "muted", { z: 1.6 }),
      ],
    };
  }
  // The magnifier docks into the header beside the query and the rows fill in as results.
  const lens: Pt = [204, 61];
  return {
    label: "A results list with a search field and two results",
    prims: [
      ...tucked,
      card,
      box(78, 56, 64, 10, 5, "query", { z: 0.6 }),
      box(78, 100, 128, 10, 5, "bar", { z: 0.6 }),
      box(78, 124, 96, 10, 5, "bar", { z: 0.6 }),
      disc(lens, 9, "outline", { z: 1 }),
      line([seg(polar(lens, 9, 45), polar(lens, 17, 45))], "ink", { z: 1 }),
      line([seg([58, 84], [230, 84])], "subtle", { z: 0.6 }),
      mark(glare(lens, 5), "muted", { z: 1, o: 0, draw: 0 }),
    ],
  };
}

function offlineScene(phase: EmptyScenePhase): EmptySceneFrame {
  const hub: Pt = [160, 92];
  const [top, bottom] = phase === "done" ? [146, 146] : phase === "loading" ? [141, 151] : [134, 158];
  const wire: EmptySceneTone = phase === "loading" ? "accent" : "ink";
  return {
    label:
      phase === "done"
        ? "A cloud joined to a device by an unbroken line, with a check on the device"
        : phase === "loading"
          ? "The broken line reaching back toward the cloud"
          : "A cloud joined to a device by a broken line",
    prims: [
      tile(160, 92, 80, 30, 15, "tuck", { z: 0.3 }),
      tile(160, 92, 104, 36, 18, "tuck", { z: 0.3 }),
      body(
        cloud(
          [
            { c: [100, 96], r: 22 },
            { c: [140, 72], r: 34 },
            { c: [188, 76], r: 28 },
            { c: [220, 98], r: 20 },
          ],
          118,
        ),
        1.3,
      ),
      park(hub, 1.3),
      park(hub, 1.3),
      park(hub, 1.3),
      box(134, 168, 52, 34, 9, phase === "done" ? "success" : phase === "loading" ? "accent" : "outline", { z: 0.7 }),
      line([seg([160, 118], [160, top])], wire, { z: 1.3, z1: 1 }),
      line([seg([160, bottom], [160, 168])], wire, { z: 1, z1: 0.7 }),
      phase === "done" ? mark(check([160, 185], 18), "success", { z: 0.7 }) : mark(slashes([160, 146]), "warning", { z: 1, draw: phase === "loading" ? 0 : 1 }),
    ],
  };
}

function inboxScene(phase: EmptyScenePhase): EmptySceneFrame {
  const lift = phase === "loading" ? 1 : 0;
  const badge: Pt = [226, 84];
  const slot: Pt = [160, 140];
  return {
    label: phase === "loading" ? "A stacked inbox while new mail is checked" : "A stacked inbox with a check mark",
    prims: [
      box(112, 72 - 8 * lift, 96, 40, 12, "back", { z: 0.25 }),
      box(100, 88 - 4 * lift, 120, 40, 12, "back", { z: 0.45 }),
      body(rrect(88, 104, 144, 72, [8, 8, 16, 16]), 0.7),
      park(slot, 0.7),
      park(slot, 0.7),
      park(slot, 0.7),
      disc(badge, 17, phase === "loading" ? "muted" : "success", { z: 1.5 }),
      line(
        chain([
          [88, 126],
          [124, 126],
          [133, 140],
          [187, 140],
          [196, 126],
          [232, 126],
        ]),
        "ink",
        { z: 0.7 },
      ),
      rest(slot, 0.7),
      mark(check(badge, 16), "success", { z: 1.5, draw: phase === "loading" ? 0 : 1 }),
    ],
  };
}

function mapScene(phase: EmptyScenePhase): EmptySceneFrame {
  const start: Pt = [90, 142];
  const pin: Pt = [206, 110];
  const found = phase === "done";
  const route = found
    ? curve([start, [114, 152], [140, 140], [160, 122], [182, 128], polar(pin, 10, 135)])
    : curve([start, [108, 124], [132, 130], [152, 108], [178, 100], [200, 84]]);
  return {
    label: found
      ? "A folded map with a dashed route that ends at a checked destination"
      : phase === "loading"
        ? "A folded map while the route is searched again"
        : "A folded map with a dashed route that ends in an x",
    prims: [
      tile(151, 107, 90, 56, 12, "tuck", { z: 0.3 }),
      tile(151, 107, 110, 70, 14, "tuck", { z: 0.3 }),
      body(
        chain(
          [
            [70, 62],
            [124, 48],
            [178, 62],
            [232, 48],
            [232, 152],
            [178, 166],
            [124, 152],
            [70, 166],
          ],
          true,
        ),
        0.8,
      ),
      park(start, 0.8),
      tile(151, 107, 54, 104, 0, "shade", { skew: Math.atan2(14, 54) / RAD, z: 0.8 }),
      found ? disc(pin, 10, "success", { z: 0.8 }) : park(start, 0.8),
      disc(start, 4, "dot", { z: 0.8 }),
      line([route], "accent", { dash: 5, z: 0.8, draw: phase === "loading" ? 0 : 1, redraw: true }),
      rest(start, 0.8),
      found ? mark(check(pin, 10), "success", { z: 0.8 }) : mark(cross([208, 76], 5), "ink", { z: 0.8, draw: phase === "loading" ? 0 : 1 }),
    ],
  };
}

/** Moves every point of a frame; used to centre each scene in the view box. */
function move(frame: EmptySceneFrame, dx: number, dy: number): EmptySceneFrame {
  return {
    ...frame,
    prims: frame.prims.map((p) => {
      const geo = [...p.geo];
      if (p.kind === "tile") {
        geo[0]! += dx;
        geo[1]! += dy;
      } else
        for (let i = 0; i < geo.length - (p.kind === "body" ? 1 : 3); i += 2) {
          geo[i]! += dx;
          geo[i + 1]! += dy;
        }
      return { ...p, geo };
    }),
  };
}

function centre(frame: EmptySceneFrame) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (x: number, y: number) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  };
  for (const p of frame.prims) {
    if (p.fx[0] < 0.01) continue;
    if (p.kind === "tile") {
      const [cx, cy, w, h] = p.geo as [number, number, number, number];
      add(cx - w / 2, cy - h / 2);
      add(cx + w / 2, cy + h / 2);
      continue;
    }
    if (p.kind !== "body" && p.fx[1] < 0.01) continue;
    for (let i = 0; i < p.geo.length - (p.kind === "body" ? 1 : 3); i += 2) add(p.geo[i]!, p.geo[i + 1]!);
  }
  return [EMPTY_SCENE_VIEW.width / 2 - (x0 + x1) / 2, EMPTY_SCENE_VIEW.height / 2 - (y0 + y1) / 2] as const;
}

const builders: Record<EmptySceneId, (phase: EmptyScenePhase) => EmptySceneFrame> = { search: searchScene, offline: offlineScene, inbox: inboxScene, map: mapScene };
const PHASES: EmptyScenePhase[] = ["idle", "loading", "done"];

/** Every frame, computed once at load, so the server and the first client render draw the same thing. */
export const EMPTY_SCENE_FRAMES = Object.fromEntries(
  (Object.keys(builders) as EmptySceneId[]).map((id) => {
    const [dx, dy] = centre(builders[id]("idle"));
    return [id, Object.fromEntries(PHASES.map((phase) => [phase, move(builders[id](phase), dx, dy)]))];
  }),
) as Record<EmptySceneId, Record<EmptyScenePhase, EmptySceneFrame>>;

const fmt = (v: number) => String(Math.round(v * 100) / 100);

function tilePath(g: ArrayLike<number>, ox: number, oy: number) {
  const w = Math.max(0, g[2]!);
  const h = Math.max(0, g[3]!);
  if (w < 0.05 || h < 0.05) return "";
  const r = Math.min(Math.max(0, g[4]!), w / 2, h / 2);
  const tan = Math.tan(g[6]! * RAD);
  const cos = Math.cos(g[5]! * RAD);
  const sin = Math.sin(g[5]! * RAD);
  const px = g[0]! + ox * g[7]!;
  const py = g[1]! + oy * g[7]!;
  const hw = w / 2;
  const hh = h / 2;
  const corners: [number, number, number][] = [
    [hw - r, -hh + r, -90],
    [hw - r, hh - r, 0],
    [-hw + r, hh - r, 90],
    [-hw + r, -hh + r, 180],
  ];
  let d = "";
  for (const [cx, cy, start] of corners) {
    for (let s = 0; s <= 6; s++) {
      const a = (start + s * 15) * RAD;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a) + (cx + r * Math.cos(a)) * tan;
      d += `${d ? "L" : "M"}${fmt(x * cos - y * sin + px)} ${fmt(x * sin + y * cos + py)}`;
    }
  }
  return `${d}Z`;
}

function span(g: ArrayLike<number>, from: number, count: number) {
  let len = 0;
  for (let i = from + 1; i < from + count; i++) len += Math.hypot(g[2 * i]! - g[2 * i - 2]!, g[2 * i + 1]! - g[2 * i - 1]!);
  return len;
}

/** Draws the first `budget` units of a polyline. Each point drifts by its own depth, so a line can stretch between two layers. */
function trace(g: ArrayLike<number>, from: number, count: number, budget: number, ox: number, oy: number, z0: number, z1: number, total: number) {
  if (budget <= 0.05) return "";
  const at = (i: number): Pt => {
    const z = z0 + (z1 - z0) * (total > 1 ? (from + i) / (total - 1) : 0);
    return [g[2 * (from + i)]! + ox * z, g[2 * (from + i) + 1]! + oy * z];
  };
  let [px, py] = at(0);
  let left = budget;
  let d = `M${fmt(px)} ${fmt(py)}`;
  for (let i = 1; i < count; i++) {
    const [x, y] = at(i);
    const len = Math.hypot(x - px, y - py);
    if (len >= left) {
      const u = len ? left / len : 0;
      return `${d}L${fmt(px + (x - px) * u)} ${fmt(py + (y - py) * u)}`;
    }
    left -= len;
    d += `L${fmt(x)} ${fmt(y)}`;
    px = x;
    py = y;
  }
  return d;
}

/** Turns a primitive's current vector into path data, plus a dash pattern for strokes. `ox`/`oy` is the pointer drift. */
export function emptyScenePath(kind: EmptySceneKind, g: ArrayLike<number>, drawn: number, ox = 0, oy = 0): { d: string; dash: string } {
  if (kind === "tile") return { d: tilePath(g, ox, oy), dash: "none" };
  if (kind === "body") {
    const z = g[2 * N]!;
    const dx = ox * z;
    const dy = oy * z;
    let d = "";
    for (let i = 0; i < N; i++) d += `${i ? "L" : "M"}${fmt(g[2 * i]! + dx)} ${fmt(g[2 * i + 1]! + dy)}`;
    return { d: `${d}Z`, dash: "none" };
  }
  const draw = Math.min(1, Math.max(0, drawn));
  const count = (g.length - 3) / 2;
  const gap = g[g.length - 3]!;
  const z0 = g[g.length - 2]!;
  const z1 = g[g.length - 1]!;
  const dash = gap > 0.2 ? `3 ${fmt(gap)}` : "none";
  if (kind === "stroke") return { d: trace(g, 0, count, draw * span(g, 0, count), ox, oy, z0, z1, count), dash };
  const first = span(g, 0, M);
  const budget = draw * (first + span(g, M, M));
  return { d: trace(g, 0, M, Math.min(budget, first), ox, oy, z0, z1, 1) + trace(g, M, M, budget - first, ox, oy, z0, z1, 1), dash };
}

/* ---------------------------------------------------------------------------------------------- */
/* Empty scenes: the motion                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/** Shapes lead, details trail: back tiles, body, front tiles, then lines and the mark. Totals stay under 0.4 s. */
export const EMPTY_SCENE_DELAYS = [0.05, 0.03, 0, 0.04, 0.07, 0.1, 0.06, 0.09, 0.11, 0.14];
/** The smaller stagger for a change of phase inside one scene. */
const NUDGE = [0.03, 0.015, 0, 0.02, 0.035, 0.05, 0.02, 0.04, 0.05, 0.07];
/** How far, in view-box units, the drawing leans toward the pointer at the edge of the stage. */
const DRIFT = 2.5;

/** Kiln's springs as stiffness and damping (mass 1) for the vector springs below. */
const SHAPE = { k: springs.glide.stiffness, c: springs.glide.damping };
const FADE = { k: 260, c: 32 };
const SWAY = { k: 90, c: 19 };

type Channel = { pos: Float64Array; vel: Float64Array; target: Float64Array; queue: { at: number; values: number[] }[]; k: number; c: number; still: boolean };
const channel = (values: number[], spring: { k: number; c: number }): Channel => ({
  pos: Float64Array.from(values),
  vel: new Float64Array(values.length),
  target: Float64Array.from(values),
  queue: [],
  ...spring,
  still: true,
});

/** Integrates one spring vector. A new target keeps the current velocity, so shapes retarget mid-flight without a hitch. */
function advance(ch: Channel, now: number, dt: number) {
  while (ch.queue.length && ch.queue[0]!.at <= now) {
    const next = ch.queue.shift();
    if (next) {
      ch.target.set(next.values);
      ch.still = false;
    }
  }
  if (!ch.still) {
    const steps = Math.max(1, Math.ceil(dt * 240));
    const h = dt / steps;
    const { pos, vel, target, k, c } = ch;
    for (let s = 0; s < steps; s++)
      for (let i = 0; i < pos.length; i++) {
        vel[i]! += (-k * (pos[i]! - target[i]!) - c * vel[i]!) * h;
        pos[i]! += vel[i]! * h;
      }
    let settled = true;
    for (let i = 0; i < pos.length; i++)
      if (Math.abs(pos[i]! - target[i]!) > 0.004 || Math.abs(vel[i]!) > 0.02) {
        settled = false;
        break;
      }
    if (settled) {
      pos.set(target);
      vel.fill(0);
      ch.still = true;
    }
  }
  return !ch.still || ch.queue.length > 0;
}

export type EmptySceneNodes = { paths: SVGPathElement[]; ghosts: SVGPathElement[]; main: SVGGElement; ghost: SVGGElement };

/**
 * One animation-frame loop drives every shape through refs, without React renders, and sleeps once everything has
 * settled. `go` moves to a new frame: shapes travel on springs, strokes redraw a beat later. With `reduced` it
 * cross-fades instead: the old drawing freezes in a ghost layer and fades out while the new one fades in. `tone` is
 * written to each path's `data-tone`, for the block's colour classes.
 */
export function createEmptySceneEngine(nodes: EmptySceneNodes, start: EmptySceneFrame) {
  const geo = start.prims.map((p) => channel(p.geo, SHAPE));
  const fx = start.prims.map((p) => channel(p.fx, FADE));
  const sway = channel([0, 0], SWAY);
  const written = nodes.paths.map((node) => ({ d: node.getAttribute("d") ?? "", o: node.getAttribute("opacity") ?? "", dash: node.getAttribute("stroke-dasharray") ?? "" }));
  let frame = start;
  let raf = 0;
  let last = 0;
  let parallax = false;

  const paint = () => {
    const ox = sway.pos[0]! * DRIFT;
    const oy = sway.pos[1]! * DRIFT;
    nodes.paths.forEach((node, i) => {
      const g = geo[i]!.pos;
      const f = fx[i]!.pos;
      const w = written[i]!;
      const { d, dash } = emptyScenePath(EMPTY_SCENE_KINDS[i]!, g, f[1]!, ox, oy);
      const o = String(Math.round(Math.min(1, Math.max(0, f[0]!)) * 1000) / 1000);
      if (d !== w.d) {
        node.setAttribute("d", d);
        w.d = d;
      }
      if (o !== w.o) {
        node.setAttribute("opacity", o);
        w.o = o;
      }
      if (dash !== w.dash) {
        node.setAttribute("stroke-dasharray", dash);
        w.dash = dash;
      }
    });
  };
  const tick = (time: number) => {
    raf = 0;
    const now = time / 1000;
    const dt = last ? Math.min(0.034, Math.max(0, now - last)) : 1 / 60;
    last = now;
    let busy = advance(sway, now, dt);
    for (let i = 0; i < geo.length; i++) busy = advance(geo[i]!, now, dt) || busy;
    for (let i = 0; i < fx.length; i++) busy = advance(fx[i]!, now, dt) || busy;
    paint();
    if (busy) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  /** Leans the drawing toward a pointer at (-1..1, -1..1) from the stage's centre; (0, 0) settles it back. */
  const pointer = (x: number, y: number) => {
    sway.queue = [];
    sway.target.set(parallax ? [x, y] : [0, 0]);
    sway.still = false;
    kick();
  };

  return {
    pointer,
    go(next: EmptySceneFrame, sceneChanged: boolean, reduced: boolean) {
      if (reduced) {
        nodes.paths.forEach((node, i) => {
          const ghost = nodes.ghosts[i]!;
          ghost.setAttribute("d", node.getAttribute("d") ?? "");
          ghost.setAttribute("opacity", node.getAttribute("opacity") ?? "1");
          ghost.setAttribute("stroke-dasharray", node.getAttribute("stroke-dasharray") ?? "none");
          ghost.dataset.tone = frame.prims[i]!.tone;
        });
        next.prims.forEach((p, i) => {
          for (const [ch, values] of [
            [geo[i]!, p.geo],
            [fx[i]!, p.fx],
          ] as const) {
            ch.queue = [];
            ch.target.set(values);
            ch.pos.set(values);
            ch.vel.fill(0);
            ch.still = true;
          }
        });
        frame = next;
        paint();
        animate(nodes.ghost, { opacity: [1, 0] }, { duration: durations.base, ease: easings.out });
        animate(nodes.main, { opacity: [0, 1] }, { duration: durations.base, ease: easings.out });
        return;
      }
      const now = performance.now() / 1000;
      const delays = sceneChanged ? EMPTY_SCENE_DELAYS : NUDGE;
      next.prims.forEach((p, i) => {
        const delay = delays[i]!;
        const f = fx[i]!;
        geo[i]!.queue = [{ at: now + delay, values: p.geo }];
        if (sceneChanged && p.redraw)
          f.queue = [
            { at: now, values: [p.fx[0], 0] },
            { at: now + delay + 0.18, values: p.fx },
          ];
        else f.queue = [{ at: now + delay + (p.fx[1] > f.target[1]! + 0.01 ? 0.12 : 0), values: p.fx }];
      });
      frame = next;
      kick();
    },
    /** Turns the pointer lean on (a fine pointer with motion allowed) or off. */
    setParallax(on: boolean) {
      parallax = on;
      if (!on) pointer(0, 0);
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
