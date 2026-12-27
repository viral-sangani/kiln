/*!
 * Kiln · Porcelain · QR code
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/qr-code.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: named QrCode, and `shown` defaults to true, so a plain code needs only `value`; colours come from
 * the tokens (`paper`: dark modules on a white tile in both modes, which every camera reads, or the theme's own
 * surface) and follow a theme change; a `label`; Kiln's reduced-motion hook (an opacity fade then). Encoding by uqr.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentProps, type Ref } from "react";
import { encode } from "uqr";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { fillLabel } from "../../../../core/controls.js";

export type QrCodeVariant = "swarm" | "ripple" | "scan" | "smoke";
export type QrCodePaper = "light" | "surface";

export interface QrCodeOrigin {
  /** Horizontal position as a share of the width, 0 at the left edge. */
  x: number;
  /** Vertical position as a share of the height, 0 at the top edge. */
  y: number;
}

export interface QrCodeProps extends Omit<ComponentProps<"canvas">, "children" | "ref" | "width" | "height"> {
  /** The text or URL the code encodes, e.g. "https://example.com/invite/7Q2K". */
  value: string;
  /** Whether the code is drawn. Turning it on builds the code piece by piece; turning it off plays the build backwards from wherever it is. Start it false and turn it true to show the build. */
  shown?: boolean;
  /** How it builds: pieces fly in on curved paths ("swarm"), pop in behind a spreading ring ("ripple"), drop in behind a bar sweeping down ("scan"), or condense out of rising smoke ("smoke"). */
  variant?: QrCodeVariant;
  /** Side of the square in px, quiet zone included, e.g. 200. */
  size?: number;
  /** Where swarm pieces fly from and where the ripple starts, e.g. `{ x: 0.5, y: 1 }` for the bottom centre. Scan and smoke ignore it. */
  origin?: QrCodeOrigin;
  /** "light" keeps dark modules on a white tile in both modes, so every camera reads it; "surface" draws ink on the panel and follows the theme (light modules in Dark, which some older scanners miss). */
  paper?: QrCodePaper;
  /** Read by screen readers, e.g. "QR code to join the workspace". Defaults to `labels.qrCode`. */
  label?: string;
  /** Every word the code writes itself, e.g. `{ qrCode: "Code QR pour {value}" }`. */
  labels?: Partial<QrCodeLabels>;
  /** Called when a build or a teardown finishes, with the `shown` value it ended on. */
  onSettled?: (shown: boolean) => void;
  ref?: Ref<HTMLCanvasElement>;
}

/** Every word QrCode writes itself. */
export interface QrCodeLabels {
  /** "QR code for {value}": the image's name when it has no `label`. */
  qrCode: string;
}

const DEFAULT_LABELS: QrCodeLabels = {
  qrCode: "QR code for {value}",
};

/** Empty modules kept around the code on every side. */
const QUIET = 2;
/** Gap between the first and the last piece starting, in ms. */
const SPREAD = 600;
/** One piece's own arrival, in ms. */
const PIECE_IN = 500;
const TOTAL = SPREAD + PIECE_IN;
/** Taking the code down runs this much faster than building it. */
const EXIT_RATE = 1.6;
/** Time constant for the clock turning around after a change mid-run, in ms. */
const TURN_MS = 90;
/** Reduced motion keeps only an opacity fade of this length, in ms. */
const REDUCED_MS = 200;
/** Random offset added to each swarm piece's start, in ms, so the order is not mechanical. */
const JITTER = 70;
/** How far a swarm path bows outward, as a share of its length; each piece adds up to BEND_SPREAD more. */
const BEND = 0.14;
const BEND_SPREAD = 0.12;
/** Extra length of a piece at top speed on the longest flight, as a share of its size. Width shrinks to keep its area. */
const STRETCH = 1.3;
/** Share of that stretch an eye takes. */
const EYE_STRETCH = 0.2;
/** How far a scan piece drops into place, in modules. */
const DROP = 1.6;
/** Height of the soft trail behind the scan bar, in px. */
const SCAN_TRAIL = 28;
/** Soft puffs in the smoke plume. */
const PUFFS = 90;
/** Life of one puff, in ms. Puffs are released over SMOKE_EMIT so the last fades out as the build ends. */
const PUFF_LIFE = 560;
const SMOKE_EMIT = SPREAD * 0.9;
/** Width of the band puffs rise from, as a share of the canvas. */
const SMOKE_BAND = 0.75;
/** A puff's radius at birth and at the end of its life, in modules. */
const PUFF_START = 1.4;
const PUFF_END = 3.6;
/** Peak opacity of one puff; overlap builds the density. */
const PUFF_ALPHA = 0.22;
/** How far a condensing piece drifts up into place, in modules. */
const SMOKE_DRIFT = 1;
const TAU = Math.PI * 2;
const QUARTER = Math.PI / 2;

/**
 * One soft puff: a radial falloff tinted with the ink colour, drawn scaled per puff. A sprite is far cheaper than a
 * gradient or a blur per draw. The falloff is drawn as an alpha mask (only its alpha survives the tint).
 */
const puffSprites = new Map<string, HTMLCanvasElement>();
function puffSprite(ink: string) {
  const cached = puffSprites.get(ink);
  if (cached) return cached;
  const s = 96;
  const sprite = document.createElement("canvas");
  sprite.width = s;
  sprite.height = s;
  const g = sprite.getContext("2d");
  if (g) {
    const fall = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    fall.addColorStop(0, "rgba(0,0,0,1)");
    fall.addColorStop(0.45, "rgba(0,0,0,0.55)");
    fall.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fall;
    g.fillRect(0, 0, s, s);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = ink;
    g.fillRect(0, 0, s, s);
  }
  puffSprites.set(ink, sprite);
  return sprite;
}

/** Smoke is soft, so it is drawn at half resolution and scaled up in one draw. */
const SMOKE_RES = 0.5;
const smokeLayers = new Map<number, CanvasRenderingContext2D | null>();
function smokeLayer(size: number) {
  if (!smokeLayers.has(size)) {
    const layer = document.createElement("canvas");
    layer.width = Math.ceil(size * SMOKE_RES);
    layer.height = layer.width;
    const lctx = layer.getContext("2d");
    lctx?.scale(SMOKE_RES, SMOKE_RES);
    smokeLayers.set(size, lctx);
  }
  return smokeLayers.get(size) ?? null;
}

/**
 * Each piece moves like a critically damped spring pulled to its cell: it leaves at rest, speeds up and eases in with
 * no overshoot, scaled to land exactly at t = 1. Local because it runs per piece on a canvas, where Motion cannot.
 */
const OMEGA = 7;
const SETTLE_END = 1 - (1 + OMEGA) * Math.exp(-OMEGA);
const settle = (t: number) => (1 - (1 + OMEGA * t) * Math.exp(-OMEGA * t)) / SETTLE_END;
/** Speed of `settle` at t, 0 to 1, peaking at t = 1 / OMEGA. */
const speedAt = (t: number) => OMEGA * t * Math.exp(1 - OMEGA * t);
const DEFAULT_ORIGIN: Record<"swarm" | "ripple", QrCodeOrigin> = { swarm: { x: 0.5, y: 1 }, ripple: { x: 0.5, y: 0.5 } };
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function hash(n: number) {
  let t = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  t ^= t >>> 13;
  t = Math.imul(t, 0xc2b2ae35);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

/** One thing that arrives: a data dot, or a whole finder eye. */
interface Piece {
  eye: boolean;
  /** Top-left corner, in px. */
  x: number;
  y: number;
  /** Side, in px. */
  side: number;
  /** Distance of its centre from the origin, 0 to 1. */
  d: number;
  /** A small per-piece random value, 0 to 1. */
  r: number;
}

interface Layout {
  cell: number;
  dot: number;
  radius: number;
  pieces: Piece[];
  /** Largest distance from the origin, in px, so the ripple ring meets each piece as it starts. */
  reach: number;
  ox: number;
  oy: number;
  size: number;
}

function isEye(x: number, y: number, n: number) {
  return (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
}

function buildLayout(value: string, size: number, origin: QrCodeOrigin): Layout {
  const { data, size: n } = encode(value || " ", { ecc: "M", border: 0 });
  const cell = Math.max(2, Math.floor(size / (n + QUIET * 2)));
  const gap = Math.max(1, Math.round(cell * 0.12));
  const dot = cell - gap;
  const start = Math.round((size - n * cell) / 2);
  const ox = origin.x * size;
  const oy = origin.y * size;
  const pieces: Piece[] = [];
  const add = (eye: boolean, x: number, y: number, side: number, seed: number) => {
    pieces.push({ eye, x, y, side, d: Math.hypot(x + side / 2 - ox, y + side / 2 - oy), r: hash(seed) });
  };
  const eyeSide = cell * 7 - gap;
  const far = start + (n - 7) * cell;
  add(true, start, start, eyeSide, -1);
  add(true, far, start, eyeSide, -2);
  add(true, start, far, eyeSide, -3);
  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark && !isEye(x, y, n)) add(false, start + x * cell, start + y * cell, dot, y * n + x);
    });
  });
  const reach = Math.max(1, ...pieces.map((p) => p.d));
  for (const p of pieces) p.d /= reach;
  return { cell, dot, radius: dot * 0.32, pieces, reach, ox, oy, size };
}

/** A finder eye: a rounded ring and a rounded core, their radii concentric. */
function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, side: number, cell: number, radius: number) {
  const r = cell * 2;
  ctx.beginPath();
  ctx.roundRect(x, y, side, side, r);
  ctx.roundRect(x + cell, y + cell, side - cell * 2, side - cell * 2, r - cell);
  ctx.fill("evenodd");
  ctx.beginPath();
  ctx.roundRect(x + cell * 2, y + cell * 2, side - cell * 4, side - cell * 4, Math.max(radius, r - cell * 2));
  ctx.fill();
}

function pieceStart(p: Piece, variant: QrCodeVariant, size: number) {
  if (variant === "scan") return clamp01((p.y + p.side / 2) / size) * SPREAD;
  if (variant === "smoke") return (1 - clamp01((p.y + p.side / 2) / size)) * (SPREAD - JITTER) + p.r * JITTER;
  if (variant === "ripple") return p.d * SPREAD;
  return p.d * (SPREAD - JITTER) + p.r * JITTER;
}

function drawSmoke(ctx: CanvasRenderingContext2D, layout: Layout, clock: number, ink: string) {
  const { size, cell, pieces } = layout;
  const lctx = smokeLayer(size);
  if (!lctx) return;
  const sprite = puffSprite(ink);
  lctx.clearRect(0, 0, size, size);
  // A soft haze where each condensing piece is gathering.
  for (const p of pieces) {
    const t = (clock - pieceStart(p, "smoke", size)) / PIECE_IN;
    if (t <= 0 || t >= 1) continue;
    const k = settle(t);
    const half = p.side / 2;
    const haze = (p.eye ? half * 1.3 : cell * 1.6) * (1.4 - k);
    lctx.globalAlpha = 0.35 * Math.min(1, t * 4) * (1 - k);
    lctx.drawImage(sprite, p.x + half - haze, p.y + half - haze + (1 - k) * cell * SMOKE_DRIFT, haze * 2, haze * 2);
  }
  for (let i = 0; i < PUFFS; i++) {
    const age = clock - (i / PUFFS) * SMOKE_EMIT;
    const u = age / PUFF_LIFE;
    if (u <= 0 || u >= 1) continue;
    const h1 = hash(i * 3 + 1);
    const h2 = hash(i * 3 + 2);
    const h3 = hash(i * 3 + 3);
    // Rises fast, then slows and spreads as it cools.
    const rise = size * (0.55 + 0.6 * h2) * (1 - (1 - u) ** 2);
    const curl = Math.sin(h3 * TAU + u * 4) * cell * 2.4 * u;
    const x = size / 2 + (h1 - 0.5) * size * SMOKE_BAND + curl;
    const y = size + cell * 2 - rise;
    const r = cell * (PUFF_START + (PUFF_END - PUFF_START) * u);
    lctx.globalAlpha = PUFF_ALPHA * Math.min(1, u * 6) * (1 - u) ** 1.5;
    lctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
  ctx.drawImage(lctx.canvas, 0, 0, size, size);
}

function draw(ctx: CanvasRenderingContext2D, layout: Layout, clock: number, variant: QrCodeVariant, reduce: boolean, ink: string, paper: string) {
  const { cell, dot, radius, pieces, reach, ox, oy, size } = layout;
  ctx.globalAlpha = 1;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = ink;

  if (reduce) {
    ctx.globalAlpha = clock / TOTAL;
    ctx.beginPath();
    for (const p of pieces) if (!p.eye) ctx.roundRect(p.x, p.y, dot, dot, radius);
    ctx.fill();
    for (const p of pieces) if (p.eye) drawEye(ctx, p.x, p.y, p.side, cell, radius);
    ctx.globalAlpha = 1;
    return;
  }

  // Landed pieces sit on whole pixels with no transform. Dots share one fill.
  ctx.beginPath();
  for (const p of pieces) if (!p.eye && clock - pieceStart(p, variant, size) >= PIECE_IN) ctx.roundRect(p.x, p.y, dot, dot, radius);
  ctx.fill();
  for (const p of pieces) if (p.eye && clock - pieceStart(p, variant, size) >= PIECE_IN) drawEye(ctx, p.x, p.y, p.side, cell, radius);

  // The wavefront each piece waits for, drawn faintly while it moves.
  const q = clock / SPREAD;
  if (q > 0 && q < 1 && (variant === "ripple" || variant === "scan")) {
    ctx.save();
    const fade = Math.sin(Math.PI * q);
    if (variant === "ripple") {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.22 * fade;
      ctx.beginPath();
      ctx.arc(ox, oy, q * reach, 0, TAU);
      ctx.stroke();
    } else {
      const y = q * size;
      const trail = ctx.createLinearGradient(0, y - SCAN_TRAIL, 0, y);
      trail.addColorStop(0, "transparent");
      trail.addColorStop(1, ink);
      ctx.globalAlpha = 0.08 * fade;
      ctx.fillStyle = trail;
      ctx.fillRect(0, y - SCAN_TRAIL, size, SCAN_TRAIL);
      ctx.globalAlpha = 0.3 * fade;
      ctx.fillStyle = ink;
      ctx.fillRect(0, y - 1, size, 1.5);
    }
    ctx.restore();
  }

  for (const p of pieces) {
    const t = (clock - pieceStart(p, variant, size)) / PIECE_IN;
    if (t <= 0 || t >= 1) continue;
    const k = settle(t);
    const half = p.side / 2;
    const cx = p.x + half;
    const cy = p.y + half;
    ctx.save();
    if (variant === "ripple") {
      // Pops in place from a round seed.
      ctx.globalAlpha = Math.min(1, t * 4);
      ctx.translate(cx, cy);
      if (p.eye) {
        ctx.scale(k, k);
        drawEye(ctx, -half, -half, p.side, cell, radius);
      } else {
        const s = dot * k;
        ctx.beginPath();
        ctx.roundRect(-s / 2, -s / 2, s, s, s / 2 + (radius - s / 2) * k);
        ctx.fill();
      }
    } else if (variant === "smoke") {
      // Condenses out of the plume: the piece firms up as it drifts up into place.
      ctx.globalAlpha = k ** 1.4;
      ctx.translate(0, (1 - k) * cell * SMOKE_DRIFT);
      if (p.eye) drawEye(ctx, p.x, p.y, p.side, cell, radius);
      else {
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, dot, dot, radius);
        ctx.fill();
      }
    } else if (variant === "scan") {
      // Drops a little way into place as the bar passes over it.
      ctx.globalAlpha = Math.min(1, t * 3);
      ctx.translate(0, -(1 - k) * cell * DROP);
      if (p.eye) drawEye(ctx, p.x, p.y, p.side, cell, radius);
      else {
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, dot, dot, radius);
        ctx.fill();
      }
    } else {
      // Swarm: a curved flight from the origin, bowing away from the centre line so the paths fan out like a fountain.
      const dx = cx - ox;
      const dy = cy - oy;
      const side = dx < 0 ? 1 : -1;
      const bend = (BEND + BEND_SPREAD * p.r) * side;
      const qx = ox + dx / 2 + dy * bend;
      const qy = oy + dy / 2 - dx * bend;
      const u = 1 - k;
      const x = u * u * ox + 2 * u * k * qx + k * k * cx;
      const y = u * u * oy + 2 * u * k * qy + k * k * cy;
      const angle = Math.atan2(u * (qy - oy) + k * (cy - qy), u * (qx - ox) + k * (cx - qx));
      const rest = Math.round(angle / QUARTER) * QUARTER;
      // Real speed along the curve, so a piece stretches most where it moves fastest. 0 at launch and on landing.
      const v = speedAt(t) * p.d;
      const along = 1 + STRETCH * v * (p.eye ? EYE_STRETCH : 1);
      const across = 1 / along;
      ctx.globalAlpha = Math.min(1, t * 6);
      ctx.translate(x, y);
      // Faces its heading in flight and turns square as it settles.
      ctx.rotate(rest + (angle - rest) * (1 - k) ** 2);
      if (p.eye) {
        ctx.scale(along, across);
        drawEye(ctx, -half, -half, p.side, cell, radius);
      } else {
        const l = dot * along;
        const w = dot * across;
        ctx.beginPath();
        ctx.roundRect(-l / 2, -w / 2, l, w, Math.min(w / 2, radius + (w / 2 - radius) * Math.min(1, v * 2)));
        ctx.fill();
      }
    }
    ctx.restore();
  }
  // The plume drifts over the code, so the dots seem to come out of it.
  if (variant === "smoke") drawSmoke(ctx, layout, clock, ink);
  ctx.globalAlpha = 1;
}

/** Each paper's utilities: modules take the text colour, the tile the background. The canvas reads both back. */
const PAPER_CLASS: Record<QrCodePaper, string> = {
  light: "text-spotlight bg-on-spotlight",
  surface: "text-ink bg-panel",
};

/** The resolved colours of the canvas itself, so a token that mixes or computes its value still reads right. */
function colours(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  return { ink: style.color || "black", paper: style.backgroundColor || "white" };
}

/**
 * A QR code drawn on a canvas that can build itself piece by piece: the dots and the three finder eyes fly in, pop in
 * behind a ring, drop in behind a sweeping bar, or condense out of smoke. One reversible clock runs it, so hiding
 * plays the build backwards and a change mid-run turns around from where it is.
 */
export function QrCode({ value, shown = true, variant = "swarm", size = 200, origin, paper = "light", label, labels, onSettled, className = "", style, ref, ...rest }: QrCodeProps) {
  const reduce = useReduceMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  // Read from the first render only: the clock must never be reset by a change of `shown`.
  const clockRef = useRef(shown ? TOTAL : 0);
  /** Clock ms per real ms, signed. Eased toward its goal on a turnaround. */
  const rateRef = useRef(0);
  const fallback = DEFAULT_ORIGIN[variant === "ripple" ? "ripple" : "swarm"];
  const ox = origin?.x ?? fallback.x;
  const oy = origin?.y ?? fallback.y;
  const layout = useMemo(() => buildLayout(value, size, { x: ox, y: oy }), [value, size, ox, oy]);

  const live = useRef({ layout, variant, reduce, paper, onSettled });
  useLayoutEffect(() => {
    live.current = { layout, variant, reduce, paper, onSettled };
  });

  const paint = () => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    const cur = live.current;
    const c = colours(canvas);
    draw(ctx, cur.layout, clockRef.current, cur.variant, cur.reduce, c.ink, c.paper);
  };

  // A backing store at device resolution, scaled once. Draws only push and pop their own transforms.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctxRef.current = ctx;
  }, [size]);

  // Repaint at the current time when the look changes, without moving the clock.
  useLayoutEffect(paint, [layout, variant, reduce, paper, size]); // eslint-disable-line react-hooks/exhaustive-deps

  // A theme change (Dark, the accent dial) repaints with the new colours.
  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => paint());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => observer.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Run the clock toward the end `shown` asks for, from wherever it is.
  useEffect(() => {
    const target = shown ? TOTAL : 0;
    if (clockRef.current === target) return;
    // From rest, start at full rate: each piece already eases out of rest.
    if (clockRef.current === 0 || clockRef.current === TOTAL) rateRef.current = shown ? 1 : -EXIT_RATE;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Real time, so slow frames drop instead of slowing the build; the cap only stops a background tab skipping to the end.
      const dt = Math.min(250, now - last);
      last = now;
      const cur = live.current;
      // A change mid-run eases the clock into the new direction, so every piece slows, stops and turns back.
      const goal = shown ? 1 : -EXIT_RATE;
      rateRef.current += (goal - rateRef.current) * (1 - Math.exp(-dt / TURN_MS));
      const scale = cur.reduce ? TOTAL / REDUCED_MS : 1;
      clockRef.current = Math.min(TOTAL, Math.max(0, clockRef.current + dt * rateRef.current * scale));
      paint();
      if (clockRef.current === target) {
        cur.onSettled?.(shown);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <canvas
      {...rest}
      ref={(node) => {
        canvasRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      role="img"
      aria-label={shown ? (label ?? fillLabel({ ...DEFAULT_LABELS, ...labels }.qrCode, { value })) : undefined}
      aria-hidden={shown ? undefined : true}
      width={size}
      height={size}
      data-slot="qr-code"
      // A ring, not a border, so the canvas keeps its exact pixel size.
      className={`aspect-square h-auto max-w-full rounded-nested ring-1 ring-line ${PAPER_CLASS[paper]} ${className}`}
      style={{ ...style, width: size }}
    />
  );
}
