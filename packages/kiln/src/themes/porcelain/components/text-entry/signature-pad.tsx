/*!
 * Kiln · Porcelain · Signature pad
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/signature-pad/signature-pad.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module, Kiln's Tabs, Input and Icon button, Kiln's motion
 * tokens and reduced-motion hook, a value / defaultValue / onValueChange pair, a "Type" tab that signs with a typed name
 * (the keyboard and screen reader alternative), ink in the theme's ink colour, exports that return a PNG data URL, an SVG
 * document or the path data instead of downloading, and the helpers renamed after the component. The ink colour and
 * width pickers, replay and the wipe animation are not ported. Takes part in forms: it posts the SVG under `name`.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Eraser, Redo2, Undo2, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";
import { Tabs } from "../navigation/tabs.js";
import { Input } from "./input.js";
import { IconButton } from "../actions/icon-button.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { fillLabel } from "../../../../core/controls.js";

/** A sampled point in pad units, with pen pressure from 0 to 1 (or -1 when the device reports none) and ms since the stroke began. */
export interface SignaturePadPoint {
  x: number;
  y: number;
  p: number;
  t: number;
}

export interface SignaturePadStroke {
  id: string;
  points: SignaturePadPoint[];
  /** The nib diameter in pad units. */
  size: number;
}

/** A drawn signature (its strokes) or a typed one (the name). */
export type SignaturePadValue = { kind: "drawn"; strokes: SignaturePadStroke[] } | { kind: "typed"; name: string };

export type SignaturePadInkWeight = "fine" | "medium" | "bold";

/** The pad's coordinate space. Strokes are stored in it and scale with the pad at every width. */
export const signaturePadSize = { width: 600, height: 260 } as const;

const WEIGHTS: Record<SignaturePadInkWeight, number> = { fine: 3.4, medium: 5.6, bold: 8.4 };
const EMPTY: SignaturePadValue = { kind: "drawn", strokes: [] };

/* ---- Stroke geometry: points become the outline of a variable-width stroke, in the spirit of perfect-freehand. ---- */

type Vec = [number, number];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Vec, n: number): Vec => [a[0] * n, a[1] * n];
const lerp = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const norm = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1]);
  return l ? [a[0] / l, a[1] / l] : [0, 0];
};
const perp = (a: Vec): Vec => [a[1], -a[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
const rotAround = (p: Vec, c: Vec, r: number): Vec => {
  const s = Math.sin(r);
  const co = Math.cos(r);
  const px = p[0] - c[0];
  const py = p[1] - c[1];
  return [px * co - py * s + c[0], px * s + py * co + c[1]];
};
const easeOut = (t: number) => t * (2 - t);

interface OutlineOptions {
  size: number;
  thinning?: number;
  streamline?: number;
  simulatePressure?: boolean;
  taperStart?: number;
  taperEnd?: number;
  /** False while the stroke is still being drawn, so its end does not taper yet. */
  last?: boolean;
}

function strokeOutline(input: SignaturePadPoint[], options: OutlineOptions): Vec[] {
  const { size, thinning = 0.62, streamline = 0.42, simulatePressure = true, taperStart = 0, taperEnd = 0, last = true } = options;
  const [head] = input;
  if (!head) return [];
  const usePen = !simulatePressure && input.some((point) => point.p > 0);

  // Streamline: each point eases toward the raw input, which removes jitter without a smoothing pass.
  const pts: { at: Vec; pressure: number; length: number; vector: Vec }[] = [];
  let prev: Vec = [head.x, head.y];
  let length = 0;
  const start = { at: prev, pressure: usePen ? head.p : 0.5, length: 0, vector: [1, 0] as Vec };
  pts.push(start);
  for (let i = 1; i < input.length; i++) {
    const sample = input[i]!;
    const raw: Vec = [sample.x, sample.y];
    const at = i === input.length - 1 && last ? raw : lerp(prev, raw, 1 - streamline);
    const d = dist(at, prev);
    if (d < 0.4) continue;
    length += d;
    pts.push({ at, pressure: usePen ? sample.p : 0.5, length, vector: norm(sub(prev, at)) });
    prev = at;
  }
  const second = pts[1];
  if (second) start.vector = second.vector;
  const total = length;

  // A tap leaves a round dot.
  if (pts.length === 1) {
    const r = Math.max(0.6, size * (0.5 - thinning * (0.5 - start.pressure)) * 0.9);
    return Array.from({ length: 18 }, (_, i) => add(start.at, mul([Math.cos((i / 18) * Math.PI * 2), Math.sin((i / 18) * Math.PI * 2)], r)));
  }

  const left: Vec[] = [];
  const right: Vec[] = [];
  let pressure = start.pressure;
  let prevVector = start.vector;
  for (let i = 0; i < pts.length; i++) {
    const point = pts[i]!;
    if (!usePen) {
      // Speed thins the line: a long step between samples reads as a fast stroke.
      const step = i === 0 ? 0 : dist(point.at, pts[i - 1]!.at);
      const speed = Math.min(1, step / size);
      pressure = Math.min(1, pressure + (1 - speed - pressure) * speed * 0.3);
    } else {
      pressure = point.pressure;
    }
    let radius = Math.max(0.25, size * (0.5 - thinning * (0.5 - pressure)));
    const ts = taperStart ? easeOut(Math.min(1, point.length / taperStart)) : 1;
    const te = taperEnd && last ? easeOut(Math.min(1, (total - point.length) / taperEnd)) : 1;
    radius = Math.max(0.12 * size, radius * Math.min(ts, te));

    const next = pts[i + 1]?.vector ?? point.vector;
    const offset = mul(perp(lerp(next, point.vector, 0.5)), radius);
    // A sharp turn sweeps round the corner so the outline does not pinch.
    if (i > 0 && i < pts.length - 1 && dot(point.vector, next) < -0.2) {
      const corner = mul(perp(prevVector), radius);
      for (let t = 0; t <= 1; t += 1 / 12) {
        left.push(rotAround(sub(point.at, corner), point.at, Math.PI * t));
        right.push(rotAround(add(point.at, corner), point.at, -Math.PI * t));
      }
    } else {
      left.push(sub(point.at, offset));
      right.push(add(point.at, offset));
    }
    prevVector = point.vector;
  }

  // Round caps: half circles swept round the first and last points, on the side facing away from the stroke.
  const cap = (center: Vec, from: Vec, to: Vec, away: Vec) => {
    const out: Vec[] = [];
    const r = dist(center, from);
    const begin = Math.atan2(from[1] - center[1], from[0] - center[0]);
    const mid = begin + Math.PI / 2;
    const sign = dot([Math.cos(mid), Math.sin(mid)], away) >= 0 ? 1 : -1;
    for (let k = 1; k < 12; k++) {
      const a = begin + (sign * Math.PI * k) / 12;
      out.push([center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r]);
    }
    out.push(to);
    return out;
  };
  const end = pts[pts.length - 1]!;
  const endCap = cap(end.at, left[left.length - 1]!, right[right.length - 1]!, mul(end.vector, -1));
  const startCap = cap(start.at, right[0]!, left[0]!, start.vector);
  return [...left, ...endCap, ...right.reverse(), ...startCap];
}

const round = (value: number) => Math.round(value * 100) / 100;
/** An outline as one smooth closed path, with quadratic curves through the midpoints of its edges. */
function outlineToPath(points: Vec[]) {
  if (points.length < 3) return "";
  let d = `M${round(points[0]![0])} ${round(points[0]![1])} Q`;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[(i + 1) % points.length]!;
    d += `${round(x0)} ${round(y0)} ${round((x0 + x1) / 2)} ${round((y0 + y1) / 2)} `;
  }
  return `${d.trimEnd()}Z`;
}

function strokePath(stroke: SignaturePadStroke, last = true) {
  const pen = stroke.points.some((point) => point.p > 0);
  return outlineToPath(
    strokeOutline(stroke.points, { size: stroke.size, simulatePressure: !pen, taperStart: stroke.size * 1.5, taperEnd: pen ? 0 : stroke.size * 5, last }),
  );
}

/* ---- Export ---- */

/** True when nothing is drawn, or the typed name is blank. */
export function signaturePadIsEmpty(value: SignaturePadValue | null | undefined) {
  if (!value) return true;
  return value.kind === "drawn" ? value.strokes.length === 0 : value.name.trim() === "";
}

/** The SVG path data of every stroke, in pad units (`signaturePadSize`). Fill it to draw the signature. */
export function signaturePadToPath(strokes: SignaturePadStroke[]) {
  return strokes.map((stroke) => strokePath(stroke)).join(" ");
}

export interface SignaturePadExportOptions {
  /** The ink, any CSS colour, e.g. "#1f2328". SVG defaults to `currentColor`; PNG to the canvas default, black. */
  color?: string;
  /** The font family of a typed signature, e.g. "Georgia, serif". Defaults to the system serif. */
  font?: string;
  /** Pixels per pad unit for PNG, e.g. 3 for print. Defaults to 2. */
  scale?: number;
}

const TYPED_SIZE = 56;
const PAD = 16;
const escapeXml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Tight bounds of the ink, padded, so an export is cropped to the signature. */
function inkBounds(strokes: SignaturePadStroke[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const stroke of strokes) {
    const r = stroke.size;
    for (const point of stroke.points) {
      minX = Math.min(minX, point.x - r);
      minY = Math.min(minY, point.y - r);
      maxX = Math.max(maxX, point.x + r);
      maxY = Math.max(maxY, point.y + r);
    }
  }
  return { x: Math.floor(minX - PAD), y: Math.floor(minY - PAD), width: Math.ceil(maxX - minX + PAD * 2), height: Math.ceil(maxY - minY + PAD * 2) };
}

/** A standalone SVG document of the signature, cropped to the ink, or "" when it is empty. */
export function signaturePadToSvg(value: SignaturePadValue, options: SignaturePadExportOptions = {}) {
  if (signaturePadIsEmpty(value)) return "";
  const color = escapeXml(options.color ?? "currentColor");
  if (value.kind === "typed") {
    const name = value.name.trim();
    const width = Math.ceil(name.length * TYPED_SIZE * 0.55 + PAD * 2);
    const height = Math.ceil(TYPED_SIZE * 1.5 + PAD);
    const font = escapeXml(options.font ?? "ui-serif, Georgia, serif");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><text x="${PAD}" y="${Math.round(TYPED_SIZE * 1.1)}" font-family="${font}" font-style="italic" font-size="${TYPED_SIZE}" fill="${color}">${escapeXml(name)}</text></svg>`;
  }
  const box = inkBounds(value.strokes);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" width="${box.width}" height="${box.height}"><path d="${signaturePadToPath(value.strokes)}" fill="${color}"/></svg>`;
}

/** A transparent PNG of the signature as a data URL, cropped to the ink. Null when it is empty or the browser has no canvas. */
export function signaturePadToDataUrl(value: SignaturePadValue, options: SignaturePadExportOptions = {}): string | null {
  if (signaturePadIsEmpty(value) || typeof document === "undefined") return null;
  const scale = options.scale ?? 2;
  const canvas = document.createElement("canvas");
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const font = `italic ${TYPED_SIZE}px ${options.font ?? "ui-serif, Georgia, serif"}`;
  if (value.kind === "typed") {
    ctx.font = font;
    const name = value.name.trim();
    const width = Math.ceil(ctx.measureText(name).width + PAD * 2);
    const height = Math.ceil(TYPED_SIZE * 1.5 + PAD);
    canvas.width = width * scale;
    canvas.height = height * scale;
    // Resizing resets the context, so the font and ink are set again.
    ctx.scale(scale, scale);
    ctx.font = font;
    if (options.color) ctx.fillStyle = options.color;
    ctx.fillText(name, PAD, Math.round(TYPED_SIZE * 1.1));
  } else {
    if (typeof Path2D === "undefined") return null;
    const box = inkBounds(value.strokes);
    canvas.width = box.width * scale;
    canvas.height = box.height * scale;
    ctx.scale(scale, scale);
    ctx.translate(-box.x, -box.y);
    if (options.color) ctx.fillStyle = options.color;
    for (const stroke of value.strokes) ctx.fill(new Path2D(strokePath(stroke)));
  }
  return canvas.toDataURL("image/png");
}

/* ---- The component ---- */

type NativeDiv = Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children">;

/** Every word SignaturePad writes itself. `{label}` is filled in. */
export interface SignaturePadLabels {
  /** "Signature: 2 strokes. Draw with a mouse, pen or finger, or use the Type tab.": the drawing surface's name. */
  pad: (pad: { label: string; strokes: number; canType: boolean }) => string;
  /** "Draw with a mouse, pen or finger.": under the drawing surface. */
  drawHint: string;
  /** "Undo" */
  undo: string;
  /** "Redo" */
  redo: string;
  /** "Clear signature" */
  clear: string;
  /** "How to sign: {label}": the Draw and Type tabs' name. */
  howToSign: string;
  /** "Draw": the tab. */
  draw: string;
  /** "Type": the tab. */
  type: string;

  // Announcements
  /** "Stroke added. 2 in the signature." */
  strokeAdded: (count: number) => string;
  /** "Undone" */
  undone: string;
  /** "Redone" */
  redone: string;
  /** "Signature cleared. Undo brings it back." */
  cleared: string;
  /** "Draw your signature": after a switch to Draw. */
  drawPrompt: string;
  /** "Type your name to sign": after a switch to Type. */
  typePrompt: string;
}

const DEFAULT_LABELS: SignaturePadLabels = {
  pad: ({ label, strokes, canType }) => `${label}: ${strokes ? `${strokes} ${strokes === 1 ? "stroke" : "strokes"}` : "empty"}. Draw with a mouse, pen or finger${canType ? ", or use the Type tab" : ""}.`,
  drawHint: "Draw with a mouse, pen or finger.",
  undo: "Undo",
  redo: "Redo",
  clear: "Clear signature",
  howToSign: "How to sign: {label}",
  draw: "Draw",
  type: "Type",
  strokeAdded: (count) => `Stroke added. ${count} in the signature.`,
  undone: "Undone",
  redone: "Redone",
  cleared: "Signature cleared. Undo brings it back.",
  drawPrompt: "Draw your signature",
  typePrompt: "Type your name to sign",
};

export interface SignaturePadProps extends NativeDiv {
  /** Names the field and the drawing surface, e.g. "Signature" or "Tenant's signature". */
  label?: string;
  /** The signature: drawn strokes or a typed name. */
  value?: SignaturePadValue;
  /** The starting signature when uncontrolled. Defaults to an empty drawing. */
  defaultValue?: SignaturePadValue;
  /** Called after every stroke, undo, clear, typed letter or switch between Draw and Type. */
  onValueChange?: (value: SignaturePadValue) => void;
  /** Printed under the baseline, e.g. "Maya Okafor, tenant". */
  signer?: string;
  /** Rests on the baseline until the first stroke, e.g. "Sign here". */
  hint?: string;
  /** The nib: fine, medium or bold. Medium by default. */
  inkWeight?: SignaturePadInkWeight;
  /** Offer the Type tab, so people who cannot draw can sign by typing their name. On by default. */
  allowTyped?: boolean;
  /** The label of the typed name field, e.g. "Type your full name". */
  typeLabel?: string;
  /** Greys it out; it can't be signed and posts nothing. */
  disabled?: boolean;
  /** Posts the signature under this name with its form, as an SVG document (`signaturePadToSvg`); empty when unsigned. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** Stops the form from being sent until it is signed. */
  required?: boolean;
  /** Every word the pad writes itself, e.g. `{ draw: "Dessiner", type: "Saisir", clear: "Effacer la signature" }`. */
  labels?: Partial<SignaturePadLabels>;
  /** Classes for the wrapper. */
  className?: string;
}

type History = { past: SignaturePadStroke[][]; future: SignaturePadStroke[][] };
type Live = { pointer: number; stamp: number; stroke: SignaturePadStroke };

const modKey = (event: ReactKeyboardEvent) => event.metaKey || event.ctrlKey;

export function SignaturePad({
  label = "Signature",
  value,
  defaultValue = EMPTY,
  onValueChange,
  signer,
  hint = "Sign here",
  inkWeight = "medium",
  allowTyped = true,
  typeLabel = "Type your full name",
  disabled: disabledProp = false,
  name,
  form,
  required,
  labels,
  className = "",
  onKeyDown,
  ref,
  ...rest
}: SignaturePadProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(root) || disabledProp;
  const rootRefs = useMergedRefs(root, ref);
  const reduce = useReduceMotion();
  const uid = useId();
  const [inner, setInner] = useState<SignaturePadValue>(defaultValue);
  const current = value ?? inner;
  const strokes = current.kind === "drawn" ? current.strokes : [];

  // Each tab keeps its draft, so switching to Type and back loses nothing.
  const drafts = useRef({ strokes: current.kind === "drawn" ? current.strokes : [], name: current.kind === "typed" ? current.name : "" });
  const [history, setHistory] = useState<History>({ past: [], future: [] });
  const [drawing, setDrawing] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const padRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<SVGPathElement>(null);
  const live = useRef<Live | null>(null);
  const counter = useRef(0);

  const emit = (next: SignaturePadValue) => {
    if (next.kind === "drawn") drafts.current.strokes = next.strokes;
    else drafts.current.name = next.name;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  const commitStrokes = (next: SignaturePadStroke[]) => {
    setHistory((h) => ({ past: [...h.past, strokes].slice(-60), future: [] }));
    emit({ kind: "drawn", strokes: next });
  };

  const toPad = (event: { clientX: number; clientY: number }) => {
    const box = padRef.current!.getBoundingClientRect();
    const width = box.width || signaturePadSize.width;
    const height = box.height || signaturePadSize.height;
    return { x: ((event.clientX - box.left) / width) * signaturePadSize.width, y: ((event.clientY - box.top) / height) * signaturePadSize.height };
  };
  const paintLive = () => {
    const stroke = live.current?.stroke;
    if (stroke && liveRef.current) liveRef.current.setAttribute("d", strokePath(stroke, false));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || live.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    padRef.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const { x, y } = toPad(event);
    const pen = event.pointerType === "pen" && event.pressure > 0;
    counter.current += 1;
    live.current = {
      pointer: event.pointerId,
      stamp: event.timeStamp,
      stroke: { id: `${uid}-${counter.current}`, size: WEIGHTS[inkWeight], points: [{ x, y, p: pen ? event.pressure : -1, t: 0 }] },
    };
    setDrawing(true);
    paintLive();
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const now = live.current;
    if (!now || now.pointer !== event.pointerId) return;
    const native = event.nativeEvent;
    const samples = typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    for (const sample of samples.length ? samples : [native]) {
      const { x, y } = toPad(sample);
      const pen = sample.pointerType === "pen" && sample.pressure > 0;
      const lastT = now.stroke.points[now.stroke.points.length - 1]!.t;
      now.stroke.points.push({ x, y, p: pen ? sample.pressure : -1, t: Math.max(lastT, sample.timeStamp - now.stamp) });
    }
    paintLive();
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const now = live.current;
    if (!now || now.pointer !== event.pointerId) return;
    live.current = null;
    setFresh(now.stroke.id);
    commitStrokes([...strokes, now.stroke]);
    liveRef.current?.setAttribute("d", "");
    setDrawing(false);
    setStatus(text.strokeAdded(strokes.length + 1));
  };

  const undo = () => {
    const previous = history.past[history.past.length - 1];
    if (!previous || live.current) return;
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [strokes, ...h.future] }));
    setFresh(null);
    emit({ kind: "drawn", strokes: previous });
    setStatus(text.undone);
  };
  const redo = () => {
    const next = history.future[0];
    if (!next || live.current) return;
    setHistory((h) => ({ past: [...h.past, strokes], future: h.future.slice(1) }));
    setFresh(null);
    emit({ kind: "drawn", strokes: next });
    setStatus(text.redone);
  };
  const clear = () => {
    if (!strokes.length || live.current) return;
    setFresh(null);
    commitStrokes([]);
    setStatus(text.cleared);
  };

  // A stroke in progress ends if the pad unmounts mid-draw, e.g. on a switch to Type.
  useEffect(
    () => () => {
      live.current = null;
    },
    [],
  );

  // A form reset puts the starting signature back, when it keeps its own.
  useFormReset(
    root,
    () => {
      live.current = null;
      setDrawing(false);
      drafts.current = { strokes: defaultValue.kind === "drawn" ? defaultValue.strokes : [], name: defaultValue.kind === "typed" ? defaultValue.name : "" };
      setHistory({ past: [], future: [] });
      if (value === undefined) setInner(defaultValue);
    },
    form
  );

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled || current.kind !== "drawn") return;
    // The typed name field keeps its own undo.
    if ((event.target as HTMLElement).closest("input, textarea, [contenteditable='true']")) return;
    const key = event.key.toLowerCase();
    if (modKey(event) && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (modKey(event) && key === "y") {
      event.preventDefault();
      redo();
    } else if (!modKey(event) && (event.key === "Delete" || event.key === "Backspace") && event.target === padRef.current) {
      event.preventDefault();
      clear();
    }
  };

  const switchTo = (mode: string) => {
    if (mode === "type") {
      emit({ kind: "typed", name: drafts.current.name });
      setStatus(text.typePrompt);
    } else {
      emit({ kind: "drawn", strokes: drafts.current.strokes });
      setStatus(text.drawPrompt);
    }
  };

  const showHint = strokes.length === 0 && !drawing;
  const fade = reduce ? { duration: 0 } : { duration: durations.base, ease: easings.out };
  const hintHidden = reduce ? { opacity: 0 } : { opacity: 0, y: 6 };
  const surface = `relative aspect-[600/260] w-full overflow-hidden rounded-panel bg-panel shadow-control ${disabled ? "opacity-60" : ""}`;

  const guide = (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <X className="absolute start-[7%] top-[72%] size-3.5 -translate-y-[calc(100%+6px)] text-ink-faint" strokeWidth={1.75} />
      <span className="absolute inset-x-[7%] top-[72%] border-t-[1.5px] border-dashed border-line" />
      {signer && <span className="absolute start-[7%] top-[calc(72%+8px)] text-caption leading-4 text-ink-muted">{signer}</span>}
    </div>
  );

  const drawPanel = (
    <div className="grid gap-2">
      <div
        ref={padRef}
        role="img"
        tabIndex={-1}
        aria-label={text.pad({ label, strokes: strokes.length, canType: allowTyped })}
        aria-disabled={disabled || undefined}
        data-drawing={drawing ? "" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`${surface} touch-none select-none outline-none transition-shadow duration-150 data-drawing:shadow-[0_0_0_1px_var(--kiln-line)] ${disabled ? "cursor-not-allowed" : "cursor-crosshair"}`}
      >
        {guide}
        <AnimatePresence initial={false}>
          {showHint && (
            <motion.span
              key="hint"
              aria-hidden
              initial={hintHidden}
              animate={{ opacity: 1, y: 0 }}
              exit={{ ...hintHidden, transition: reduce ? { duration: 0 } : { duration: durations.fast } }}
              transition={fade}
              className="pointer-events-none absolute left-1/2 top-[72%] -translate-x-1/2 -translate-y-[calc(100%+8px)] whitespace-nowrap text-lead leading-6 text-ink-faint"
            >
              {hint}
            </motion.span>
          )}
        </AnimatePresence>
        <svg viewBox={`0 0 ${signaturePadSize.width} ${signaturePadSize.height}`} preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible fill-ink">
          <AnimatePresence initial={false}>
            {strokes.map((stroke) => (
              <motion.path
                key={stroke.id}
                d={strokePath(stroke)}
                initial={fresh === stroke.id ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: reduce ? { duration: 0 } : { duration: durations.base, ease: easings.out } }}
                transition={fade}
              />
            ))}
          </AnimatePresence>
          <path ref={liveRef} />
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-caption leading-4 text-ink-muted">{text.drawHint}</span>
        <span className="flex items-center gap-0.5">
          <IconButton size="sm" aria-label={text.undo} aria-keyshortcuts="Control+Z Meta+Z" disabled={disabled || !history.past.length} onClick={undo}>
            <Undo2 strokeWidth={1.75} />
          </IconButton>
          <IconButton size="sm" aria-label={text.redo} aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" disabled={disabled || !history.future.length} onClick={redo}>
            <Redo2 strokeWidth={1.75} />
          </IconButton>
          <IconButton size="sm" aria-label={text.clear} disabled={disabled || !strokes.length} onClick={clear}>
            <Eraser strokeWidth={1.75} />
          </IconButton>
        </span>
      </div>
    </div>
  );

  const typedName = current.kind === "typed" ? current.name : drafts.current.name;
  const typePanel = (
    <div className="grid gap-3">
      <Input
        label={typeLabel}
        value={typedName}
        disabled={disabled}
        autoComplete="name"
        clearable
        onValueChange={(name) => emit({ kind: "typed", name })}
        onClear={() => emit({ kind: "typed", name: "" })}
      />
      <div aria-hidden className={surface}>
        {guide}
        <span
          className={`absolute start-[calc(7%+1.5rem)] end-[7%] top-[72%] -translate-y-[calc(100%+2px)] truncate pb-1 font-serif text-display leading-tight italic ${
            typedName.trim() ? "text-ink" : "text-ink-faint"
          }`}
        >
          {typedName.trim() || hint}
        </span>
      </div>
    </div>
  );

  return (
    <div {...rest} ref={rootRefs} role="group" aria-labelledby={`${uid}-label`} onKeyDown={handleKeyDown} className={`relative grid w-full min-w-0 gap-2 ${className}`}>
      <span id={`${uid}-label`} className="text-body font-medium leading-5 text-ink">
        {label}
      </span>
      {allowTyped ? (
        <Tabs
          variant="pill"
          size="md"
          label={fillLabel(text.howToSign, { label })}
          value={current.kind === "drawn" ? "draw" : "type"}
          onValueChange={switchTo}
          items={[
            { value: "draw", label: text.draw, content: drawPanel, disabled },
            { value: "type", label: text.type, content: typePanel, disabled },
          ]}
        />
      ) : (
        drawPanel
      )}
      <FormValue
        name={name}
        form={form}
        value={signaturePadToSvg(current)}
        disabled={disabled}
        required={required}
        onMissing={() => padRef.current?.focus({ preventScroll: true })}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {status}
      </span>
    </div>
  );
}
