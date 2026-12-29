/*!
 * Kiln · Porcelain · Color picker
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/color-picker/color-picker.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/color-picker.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the CSS module, Kiln's Icon button, Kiln's motion tokens and
 * reduced-motion hook, the panel shown in Kiln's Popover (in the body, or in the open dialog that holds it) or inline,
 * an open / defaultOpen / onOpenChange pair, beUI's numeric RGB and HSL channel fields and preset swatches (aria-pressed)
 * in place of Arc's saved, reorderable swatches, 28 px hit areas on every thumb, and the helpers renamed after the
 * component. The contrast readout, the OKLCH field and the swatch-to-panel morph are not ported; OKLCH is still read.
 * The area, hue and opacity tracks paint the colour space itself, so their gradients are built from colour values.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Check, Pipette } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { IconButton } from "../actions/icon-button.js";
import { Popover } from "../overlays/popover.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";

export type ColorPickerFormat = "hex" | "rgb" | "hsl" | "oklch";
/** Hue in degrees (0 to 360); saturation, value (brightness) and alpha from 0 to 1. */
export interface ColorPickerHsva {
  h: number;
  s: number;
  v: number;
  a: number;
}
export interface ColorPickerSwatch {
  /** Any colour the picker reads, e.g. "#2F6BFF". */
  value: string;
  /** What a screen reader says, e.g. "Ocean". Defaults to the hex value. */
  label?: string;
}

type Rgba = { r: number; g: number; b: number; a: number };
type FieldFormat = "hex" | "rgb" | "hsl";

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const round = (value: number, digits = 0) => {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
};

/* ---- Colour math. sRGB channels run from 0 to 1. ---- */

function hsvToRgb({ h, s, v, a }: ColorPickerHsva): Rgba {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return { r: f(5), g: f(3), b: f(1), a };
}
function rgbToHsv({ r, g, b, a }: Rgba, hue = 0): ColorPickerHsva {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = hue;
  if (d > 1e-6) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max, a };
}
function hslToRgb(h: number, s: number, l: number, a: number): Rgba {
  const k = (n: number) => (n + h / 30) % 12;
  const c = s * Math.min(l, 1 - l);
  const f = (n: number) => l - c * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: f(0), g: f(8), b: f(4), a };
}
function rgbToHsl({ r, g, b }: Rgba, hue: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d < 1e-6 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h: d < 1e-6 ? hue : rgbToHsv({ r, g, b, a: 1 }).h, s, l };
}
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function rgbToOklch({ r, g, b }: Rgba, hue: number) {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: C < 0.0005 ? hue : H };
}
function oklchToRgb(L: number, C: number, H: number, a: number): Rgba {
  const A = C * Math.cos((H * Math.PI) / 180);
  const B = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: clamp(fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    g: clamp(fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    b: clamp(fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
    a,
  };
}
const byte = (c: number) => Math.round(clamp(c) * 255);
const hex2 = (c: number) => byte(c).toString(16).padStart(2, "0").toUpperCase();

/** "#2F6BFF", with two alpha digits when the colour is not opaque, e.g. "#2F6BFF80". */
export function colorPickerToHex(hsva: ColorPickerHsva) {
  const { r, g, b, a } = hsvToRgb(hsva);
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 0.999 ? hex2(a) : ""}`;
}

/** Writes a colour as hex, rgb(), hsl() or oklch(), in modern syntax with alpha as a percentage when it is not opaque. */
export function colorPickerFormat(hsva: ColorPickerHsva, format: ColorPickerFormat) {
  const rgb = hsvToRgb(hsva);
  const alpha = hsva.a < 0.999 ? ` / ${Math.round(hsva.a * 100)}%` : "";
  if (format === "hex") return colorPickerToHex(hsva);
  if (format === "rgb") return `rgb(${byte(rgb.r)} ${byte(rgb.g)} ${byte(rgb.b)}${alpha})`;
  if (format === "hsl") {
    const { h, s, l } = rgbToHsl(rgb, hsva.h);
    return `hsl(${Math.round(h) % 360} ${Math.round(s * 100)}% ${Math.round(l * 100)}%${alpha})`;
  }
  const { l, c, h } = rgbToOklch(rgb, hsva.h);
  return `oklch(${round(l * 100, 1)}% ${round(c, 3)} ${round(h, 1) % 360}${alpha})`;
}

const readAlpha = (text?: string) => (text === undefined ? 1 : text.endsWith("%") ? clamp(parseFloat(text) / 100) : clamp(parseFloat(text)));

/** Reads hex, rgb(), hsl() and oklch(), in modern or comma syntax. `hue` is kept for greys, which have none. Null for anything else. */
export function colorPickerParse(input: string, hue = 0): ColorPickerHsva | null {
  const text = input.trim().toLowerCase();
  let match = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (match) {
    let digits = match[1]!;
    if (digits.length <= 4)
      digits = digits
        .split("")
        .map((d) => d + d)
        .join("");
    const n = (i: number) => parseInt(digits.slice(i, i + 2), 16) / 255;
    return rgbToHsv({ r: n(0), g: n(2), b: n(4), a: digits.length === 8 ? n(6) : 1 }, hue);
  }
  match = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+%?))?\s*\)$/.exec(text);
  if (match) return rgbToHsv({ r: clamp(+match[1]! / 255), g: clamp(+match[2]! / 255), b: clamp(+match[3]! / 255), a: readAlpha(match[4]) }, hue);
  match = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?(?:\s*[/,]\s*([\d.]+%?))?\s*\)$/.exec(text);
  if (match) {
    const h = +match[1]! % 360;
    return { ...rgbToHsv(hslToRgb(h, clamp(+match[2]! / 100), clamp(+match[3]! / 100), readAlpha(match[4])), h), h };
  }
  match = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+%?))?\s*\)$/.exec(text);
  if (match) {
    const L = match[2] ? +match[1]! / 100 : +match[1]!;
    return rgbToHsv(oklchToRgb(clamp(L), +match[3]!, +match[4]!, readAlpha(match[5])), hue);
  }
  return null;
}

/* ---- Pieces ---- */

const noSubscribe = () => () => {};
type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const hasEyeDropper = () => typeof window !== "undefined" && "EyeDropper" in window;

/** A checkerboard behind translucent colour, so opacity reads as opacity. */
const CHECKER = "repeating-conic-gradient(var(--kiln-rail-strong) 0 25%, var(--kiln-panel) 0 50%) 0 0 / 8px 8px";
const ringBase = "outline-none focus-visible:ring-2 focus-visible:ring-signal";
const ring = `${ringBase} focus-visible:ring-offset-2 focus-visible:ring-offset-panel`;
// A 20 px thumb with a 28 px hit area. The panel-coloured rim and the soft edge keep it visible on any colour.
const thumb = `absolute size-5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full before:absolute before:-inset-1 before:content-[''] shadow-[0_0_0_3px_var(--kiln-panel),0_0_0_4px_color-mix(in_srgb,var(--kiln-ink)_22%,transparent),0_2px_6px_2px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] ${ringBase} focus-visible:ring-offset-4 focus-visible:ring-offset-panel`;
// The track's colour stops sit at the ends of the thumb's travel, so the colour under the thumb is the value it reports.
const TRAVEL = 10;
const along = (fraction: number) => `calc(${TRAVEL}px + (100% - ${TRAVEL * 2}px) * ${fraction})`;

/** Springs a thumb to its new spot, or follows the pointer exactly while dragging and under reduced motion. */
function useFollow(target: number, reduce: boolean, dragging: boolean) {
  const value = useMotionValue(target);
  useEffect(() => {
    if (reduce || dragging) {
      value.jump(target);
      return;
    }
    const controls = animate(value, target, springs.snap);
    return () => controls.stop();
  }, [dragging, reduce, target, value]);
  return value;
}

/** Tracks a pointer drag over an element and reports its position as fractions of the element's box, less an inset on x. */
function usePad(onMove: (x: number, y: number) => void, onActive: (active: boolean) => void, disabled: boolean, insetX = 0) {
  const pointer = useRef<number | null>(null);
  const read = (event: ReactPointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const width = Math.max(1, box.width - insetX * 2);
    onMove(clamp((event.clientX - box.left - insetX) / width), clamp((event.clientY - box.top) / (box.height || 1)));
  };
  const end = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    onActive(false);
  };
  return {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      if (disabled || event.button !== 0 || pointer.current !== null) return;
      event.preventDefault();
      pointer.current = event.pointerId;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true });
      onActive(true);
      read(event);
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
      if (event.pointerId === pointer.current) read(event);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** Arrows step by one, Shift or the Page keys by ten. */
function stepOf(event: ReactKeyboardEvent, axis: "x" | "both") {
  const size = event.shiftKey ? 10 : 1;
  const steps: Record<string, [number, number]> = {
    ArrowRight: [size, 0],
    ArrowLeft: [-size, 0],
    ArrowUp: axis === "both" ? [0, size] : [size, 0],
    ArrowDown: axis === "both" ? [0, -size] : [-size, 0],
    PageUp: axis === "both" ? [0, 10] : [10, 0],
    PageDown: axis === "both" ? [0, -10] : [-10, 0],
  };
  return steps[event.key] ?? null;
}

function Chip({ color, className = "" }: { color: string; className?: string }) {
  return (
    <span aria-hidden className={`relative block shrink-0 overflow-hidden rounded-full ${className}`} style={{ background: CHECKER }}>
      <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)]" style={{ background: color }} />
    </span>
  );
}

interface SliderProps {
  label: string;
  value: number;
  max: number;
  valueText: string;
  track: string;
  fill: string;
  reduce: boolean;
  disabled: boolean;
  onChange: (value: number) => void;
}

function Slider({ label, value, max, valueText, track, fill, reduce, disabled, onChange }: SliderProps) {
  const [dragging, setDragging] = useState(false);
  const x = useFollow(value / max, reduce, dragging);
  const left = useTransform(x, (v) => along(v));
  const pad = usePad((fx) => onChange(fx * max), setDragging, disabled, TRAVEL);
  return (
    <div {...pad} className={`relative h-7 touch-none ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
      <div
        aria-hidden
        className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent)]"
        style={{ background: track }}
      />
      <motion.div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        aria-valuetext={valueText}
        aria-disabled={disabled || undefined}
        animate={{ scale: dragging && !reduce ? 1.15 : 1 }}
        transition={reduce ? { duration: 0 } : springs.snap}
        style={{ left, top: "50%", background: CHECKER }}
        className={thumb}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            onChange(event.key === "Home" ? 0 : max);
            return;
          }
          const step = stepOf(event, "x");
          if (!step) return;
          event.preventDefault();
          onChange(clamp(value + step[0], 0, max));
        }}
      >
        <span aria-hidden className="absolute inset-0 rounded-full" style={{ background: fill }} />
      </motion.div>
    </div>
  );
}

const fieldBox = `h-8 w-full min-w-0 rounded-control-sm bg-inset text-label leading-5 text-ink tabular-nums transition-shadow placeholder:text-ink-faint disabled:cursor-not-allowed ${ring}`;

function ChannelField({ name, short, value, max, disabled, onChange }: { name: string; short: string; value: number; max: number; disabled: boolean; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = Math.round(value);
  return (
    <label className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        aria-label={name}
        value={draft ?? String(shown)}
        onChange={(event) => {
          const next = event.target.value.replace(/[^\d]/g, "").slice(0, 3);
          setDraft(next);
          if (next !== "") onChange(clamp(Number(next), 0, max));
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          const delta = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
          if (delta) {
            event.preventDefault();
            setDraft(null);
            onChange(clamp(shown + delta * (event.shiftKey ? 10 : 1), 0, max));
          } else if (event.key === "Enter") {
            setDraft(null);
          }
        }}
        className={`${fieldBox} px-1 text-center`}
      />
      <span aria-hidden className="text-micro font-medium leading-3 text-ink-muted">
        {short}
      </span>
    </label>
  );
}

const FORMATS: FieldFormat[] = ["hex", "rgb", "hsl"];

/** Every word Color picker writes itself, besides `label`. `{label}` is the picker's label. */
export interface ColorPickerLabels {
  // The header
  /** Names the eyedropper button: "Pick a color from the screen". */
  pickFromScreen: string;
  /** Names the button that closes the panel: "Done". */
  done: string;
  /** Names the panel behind the trigger: "{label} picker". */
  picker: string;
  // The square and the sliders
  /** Names the saturation and brightness square: "{label} saturation and brightness". */
  area: string;
  /** What screen readers call the square: "2D slider". */
  areaRole: string;
  /** The square's value; `{saturation}` and `{brightness}` are percents: "Saturation {saturation}%, brightness {brightness}%". */
  areaValue: string;
  /** Names the hue slider: "{label} hue". */
  hue: string;
  /** The hue slider's value: "{degrees} degrees". */
  hueValue: string;
  /** Names the opacity slider: "{label} opacity". */
  opacity: string;
  /** The opacity slider's value: "{percent}%". */
  opacityValue: string;
  // The fields
  /** Names the button that switches the fields; `{format}` is the current one: "Format: {format}. Switch format". */
  format: string;
  /** The hex format: "Hex". */
  formatHex: string;
  /** The RGB format: "RGB". */
  formatRgb: string;
  /** The HSL format: "HSL". */
  formatHsl: string;
  /** Names the hex field: "{label} value". */
  value: string;
  /** Names the red field: "{label} red". */
  red: string;
  /** Names the green field: "{label} green". */
  green: string;
  /** Names the blue field: "{label} blue". */
  blue: string;
  /** Names the hue field: "{label} hue". */
  hueField: string;
  /** Names the saturation field: "{label} saturation". */
  saturation: string;
  /** Names the lightness field: "{label} lightness". */
  lightness: string;
  /** Names the opacity field: "{label} opacity percent". */
  opacityField: string;
  /** The letter under the red field: "R". */
  redShort: string;
  /** The letter under the green field: "G". */
  greenShort: string;
  /** The letter under the blue field: "B". */
  blueShort: string;
  /** The letter under the hue field: "H". */
  hueShort: string;
  /** The letter under the saturation field: "S". */
  saturationShort: string;
  /** The letter under the lightness field: "L". */
  lightnessShort: string;
  /** The letter under the opacity field: "A". */
  opacityShort: string;
  /** Shown when the typed colour can't be read: "Enter a hex, RGB, HSL or OKLCH color". */
  invalid: string;
  /** Names the preset colours: "Swatches". */
  swatches: string;
}

const DEFAULT_LABELS: ColorPickerLabels = {
  pickFromScreen: "Pick a color from the screen",
  done: "Done",
  picker: "{label} picker",
  area: "{label} saturation and brightness",
  areaRole: "2D slider",
  areaValue: "Saturation {saturation}%, brightness {brightness}%",
  hue: "{label} hue",
  hueValue: "{degrees} degrees",
  opacity: "{label} opacity",
  opacityValue: "{percent}%",
  format: "Format: {format}. Switch format",
  formatHex: "Hex",
  formatRgb: "RGB",
  formatHsl: "HSL",
  value: "{label} value",
  red: "{label} red",
  green: "{label} green",
  blue: "{label} blue",
  hueField: "{label} hue",
  saturation: "{label} saturation",
  lightness: "{label} lightness",
  opacityField: "{label} opacity percent",
  redShort: "R",
  greenShort: "G",
  blueShort: "B",
  hueShort: "H",
  saturationShort: "S",
  lightnessShort: "L",
  opacityShort: "A",
  invalid: "Enter a hex, RGB, HSL or OKLCH color",
  swatches: "Swatches",
};

const FORMAT_KEYS = { hex: "formatHex", rgb: "formatRgb", hsl: "formatHsl" } as const satisfies Record<FieldFormat, keyof ColorPickerLabels>;

/* ---- The component ---- */

type NativeDiv = Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children">;

export interface ColorPickerProps extends NativeDiv {
  /** Names the trigger, the panel and its fields, e.g. "Brand color". */
  label?: string;
  /** The colour: hex, rgb(), hsl() or oklch(), e.g. "#2F6BFF". */
  value?: string;
  /** The starting colour when uncontrolled, e.g. "#2F6BFF". */
  defaultValue?: string;
  /** Called with the colour as hex, e.g. "#2F6BFF", or "#2F6BFF80" when it is not opaque. */
  onValueChange?: (hex: string) => void;
  /** Show the opacity slider and channel. On by default. */
  alpha?: boolean;
  /** Preset colours under the fields, e.g. ["#2F6BFF", { value: "#E5484D", label: "Tomato" }]. */
  swatches?: (string | ColorPickerSwatch)[];
  /** Show the picker in place instead of in a panel behind a trigger. */
  inline?: boolean;
  /** Whether the panel is open (anchored picker only). */
  open?: boolean;
  /** Open on mount when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** The fields shown first: hex, RGB channels or HSL channels. Hex by default. */
  defaultFormat?: FieldFormat;
  /** Turns the picker off; a disabled picker posts nothing. */
  disabled?: boolean;
  /** Posts the colour under this name, as hex: "#2F6BFF", or "#2F6BFF80" when it is not opaque. */
  name?: string;
  /** The id of the form to post with, when the picker sits outside it. */
  form?: string;
  /** The words it writes itself, to translate them, e.g. `{ done: "Fertig", hue: "{label}: Farbton" }`. */
  labels?: Partial<ColorPickerLabels>;
  /** Classes for the wrapper. */
  className?: string;
}

export function ColorPicker({
  label = "Color",
  value,
  defaultValue = "#2F6BFF",
  onValueChange,
  alpha = true,
  swatches,
  inline = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  defaultFormat = "hex",
  disabled: disabledProp = false,
  name,
  form,
  labels,
  className = "",
  ref,
  ...rest
}: ColorPickerProps) {
  const cardSkin = useSkin("card", "raised");
  const rootRef = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(rootRef) || disabledProp;
  const t = { ...DEFAULT_LABELS, ...labels };
  const named = (template: string) => fillLabel(template, { label });
  const reduce = useReduceMotion();
  const uid = useId();
  const canPick = useSyncExternalStore(noSubscribe, hasEyeDropper, () => false);

  const [hsva, setHsva] = useState<ColorPickerHsva>(() => colorPickerParse(value ?? defaultValue) ?? { h: 220, s: 0.8, v: 1, a: 1 });
  // A controlled value that changes from outside moves the thumbs; one we just sent keeps the hue the user chose.
  const [synced, setSynced] = useState(value);
  if (value !== undefined && value !== synced) {
    setSynced(value);
    if (value.toUpperCase() !== colorPickerToHex(hsva)) {
      const next = colorPickerParse(value, hsva.h);
      if (next) setHsva(next);
    }
  }
  const [format, setFormat] = useState<FieldFormat>(defaultFormat);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [areaActive, setAreaActive] = useState(false);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = !inline && (openProp ?? innerOpen) && !disabled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
    if (!next) {
      setDraft(null);
      setInvalid(false);
    }
  };

  const areaThumbRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useMergedRefs(rootRef, ref);
  useFormReset(rootRef, () => {
    if (value !== undefined) return;
    const start = colorPickerParse(defaultValue);
    if (start) setHsva(start);
    setDraft(null);
    setInvalid(false);
  }, form);
  const shakeX = useMotionValue(0);

  const hex = colorPickerToHex(hsva);
  const rgb = hsvToRgb(hsva);
  const css = `rgb(${byte(rgb.r)} ${byte(rgb.g)} ${byte(rgb.b)} / ${round(hsva.a, 3)})`;
  const opaque = `rgb(${byte(rgb.r)} ${byte(rgb.g)} ${byte(rgb.b)})`;
  const pure = `hsl(${round(hsva.h, 2)} 100% 50%)`;

  const commit = (next: ColorPickerHsva) => {
    setHsva(next);
    const nextHex = colorPickerToHex(next);
    if (nextHex !== hex) onValueChange?.(nextHex);
  };

  const submitDraft = () => {
    if (draft === null) return true;
    const next = colorPickerParse(draft, hsva.h);
    if (!next) {
      setInvalid(true);
      if (!reduce) animate(shakeX, [0, -5, 4, -2, 0], { duration: 0.32 });
      return false;
    }
    commit(alpha ? next : { ...next, a: 1 });
    setDraft(null);
    setInvalid(false);
    return true;
  };

  const pickFromScreen = () => {
    if (!canPick) return;
    const Ctor = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper;
    new Ctor()
      .open()
      .then((result) => {
        const next = colorPickerParse(result.sRGBHex, hsva.h);
        if (next) commit({ ...next, a: hsva.a });
      })
      .catch(() => {});
  };

  // The saturation and brightness area.
  const areaX = useFollow(hsva.s, reduce, areaActive);
  const areaY = useFollow(1 - hsva.v, reduce, areaActive);
  const areaLeft = useTransform(areaX, (v) => `${v * 100}%`);
  const areaTop = useTransform(areaY, (v) => `${v * 100}%`);
  const areaPad = usePad((x, y) => commit({ ...hsva, s: x, v: 1 - y }), setAreaActive, disabled);

  const hueStops = Array.from({ length: 7 }, (_, i) => `hsl(${i * 60} 100% 50%) ${along(i / 6)}`).join(", ");
  const sat = Math.round(hsva.s * 100);
  const bright = Math.round(hsva.v * 100);
  const hsl = rgbToHsl(rgb, hsva.h);
  const fromRgb = (patch: Partial<{ r: number; g: number; b: number }>) => {
    const bytes = { r: byte(rgb.r), g: byte(rgb.g), b: byte(rgb.b), ...patch };
    commit(rgbToHsv({ r: bytes.r / 255, g: bytes.g / 255, b: bytes.b / 255, a: hsva.a }, hsva.h));
  };
  const fromHsl = (patch: Partial<{ h: number; s: number; l: number }>) => {
    const next = { h: Math.round(hsl.h), s: Math.round(hsl.s * 100), l: Math.round(hsl.l * 100), ...patch };
    const h = clamp(next.h, 0, 360) % 360;
    commit({ ...rgbToHsv(hslToRgb(h, next.s / 100, next.l / 100, hsva.a), h), h });
  };
  const channels =
    format === "rgb"
      ? [
          { key: "r", short: t.redShort, name: named(t.red), max: 255, value: byte(rgb.r), set: (n: number) => fromRgb({ r: n }) },
          { key: "g", short: t.greenShort, name: named(t.green), max: 255, value: byte(rgb.g), set: (n: number) => fromRgb({ g: n }) },
          { key: "b", short: t.blueShort, name: named(t.blue), max: 255, value: byte(rgb.b), set: (n: number) => fromRgb({ b: n }) },
        ]
      : [
          { key: "h", short: t.hueShort, name: named(t.hueField), max: 360, value: hsl.h, set: (n: number) => fromHsl({ h: n }) },
          { key: "s", short: t.saturationShort, name: named(t.saturation), max: 100, value: hsl.s * 100, set: (n: number) => fromHsl({ s: n }) },
          { key: "l", short: t.lightnessShort, name: named(t.lightness), max: 100, value: hsl.l * 100, set: (n: number) => fromHsl({ l: n }) },
        ];
  if (alpha) channels.push({ key: "a", short: t.opacityShort, name: named(t.opacityField), max: 100, value: hsva.a * 100, set: (n: number) => commit({ ...hsva, a: n / 100 }) });

  const presets = (swatches ?? []).map((entry) => (typeof entry === "string" ? { value: entry } : entry));
  const errorId = `${uid}-error`;

  /** The picker itself; `done` adds a Done button that closes the panel and hands focus back to the trigger. */
  const renderBody = (done?: () => void): ReactNode => (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex items-center gap-2.5">
        <Chip color={css} className="size-8" />
        <span className="grid min-w-0 flex-1 leading-tight">
          <span className="truncate text-caption text-ink-muted">{label}</span>
          <span className="text-label font-medium tabular-nums text-ink">{hex}</span>
        </span>
        {canPick && (
          <IconButton size="sm" aria-label={t.pickFromScreen} disabled={disabled} onClick={pickFromScreen}>
            <Pipette strokeWidth={1.75} />
          </IconButton>
        )}
        {done && (
          <IconButton size="sm" aria-label={t.done} onClick={done}>
            <Check strokeWidth={1.75} />
          </IconButton>
        )}
      </div>

      <div
        {...areaPad}
        className={`relative h-40 touch-none rounded-control shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_10%,transparent)] ${disabled ? "cursor-not-allowed opacity-60" : "cursor-crosshair"}`}
        // Saturation runs left to right and brightness bottom to top, over the pure hue: the colour space itself.
        style={{ background: `linear-gradient(to top, hsl(0 0% 0%), transparent), linear-gradient(to right, hsl(0 0% 100%), transparent), ${pure}` }}
      >
        <motion.div
          ref={areaThumbRef}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={named(t.area)}
          aria-roledescription={t.areaRole}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={sat}
          aria-valuetext={fillLabel(t.areaValue, { saturation: sat, brightness: bright })}
          aria-disabled={disabled || undefined}
          animate={{ scale: areaActive && !reduce ? 1.15 : 1 }}
          transition={reduce ? { duration: 0 } : springs.snap}
          style={{ left: areaLeft, top: areaTop, background: opaque }}
          className={thumb}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === "Home" || event.key === "End") {
              event.preventDefault();
              commit({ ...hsva, s: event.key === "Home" ? 0 : 1 });
              return;
            }
            const step = stepOf(event, "both");
            if (!step) return;
            event.preventDefault();
            commit({ ...hsva, s: clamp(hsva.s + step[0] / 100), v: clamp(hsva.v + step[1] / 100) });
          }}
        />
      </div>

      <div className="grid gap-1">
        <Slider
          label={named(t.hue)}
          value={hsva.h}
          max={360}
          valueText={fillLabel(t.hueValue, { degrees: Math.round(hsva.h) })}
          track={`linear-gradient(to right, ${hueStops})`}
          fill={pure}
          reduce={reduce}
          disabled={disabled}
          onChange={(h) => commit({ ...hsva, h: clamp(h, 0, 360) })}
        />
        {alpha && (
          <Slider
            label={named(t.opacity)}
            value={hsva.a * 100}
            max={100}
            valueText={fillLabel(t.opacityValue, { percent: Math.round(hsva.a * 100) })}
            track={`linear-gradient(to right, transparent ${TRAVEL}px, ${opaque} calc(100% - ${TRAVEL}px)), ${CHECKER}`}
            fill={css}
            reduce={reduce}
            disabled={disabled}
            onChange={(a) => commit({ ...hsva, a: clamp(a / 100) })}
          />
        )}
      </div>

      <div className="grid gap-1.5">
        <motion.div style={{ x: shakeX }} className="flex items-start gap-1.5">
          <button
            type="button"
            disabled={disabled}
            aria-label={fillLabel(t.format, { format: t[FORMAT_KEYS[format]] })}
            onClick={() => {
              setFormat(FORMATS[(FORMATS.indexOf(format) + 1) % FORMATS.length]!);
              setDraft(null);
              setInvalid(false);
            }}
            className={`h-8 min-w-12 shrink-0 rounded-control-sm bg-tint px-2 text-caption font-medium text-ink transition-colors hover:bg-rail dark:bg-rail dark:hover:bg-rail-strong disabled:cursor-not-allowed ${ring}`}
          >
            {t[FORMAT_KEYS[format]]}
          </button>
          {format === "hex" ? (
            <input
              type="text"
              spellCheck={false}
              autoComplete="off"
              disabled={disabled}
              aria-label={named(t.value)}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              value={draft ?? (alpha ? hex : hex.slice(0, 7))}
              onChange={(event) => {
                setDraft(event.target.value);
                setInvalid(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (submitDraft()) event.currentTarget.select();
                } else if (event.key === "Escape" && draft !== null) {
                  // Escape drops the draft first; a second Escape closes the panel.
                  event.preventDefault();
                  event.stopPropagation();
                  setDraft(null);
                  setInvalid(false);
                }
              }}
              onBlur={() => {
                if (!submitDraft()) {
                  setDraft(null);
                  setInvalid(false);
                }
              }}
              className={`${fieldBox} px-2.5 ${invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : ""}`}
            />
          ) : (
            <span className="flex min-w-0 flex-1 gap-1.5">
              {channels.map((channel) => (
                <ChannelField
                  key={`${format}-${channel.key}`}
                  name={channel.name}
                  short={channel.short}
                  value={channel.value}
                  max={channel.max}
                  disabled={disabled}
                  onChange={channel.set}
                />
              ))}
            </span>
          )}
        </motion.div>
        <p id={errorId} aria-live="polite" className="text-caption leading-4 text-critical-ink empty:hidden">
          {invalid ? t.invalid : ""}
        </p>
      </div>

      {presets.length > 0 && (
        <div role="group" aria-label={t.swatches} className="flex flex-wrap gap-1">
          {presets.map((swatch) => {
            const parsed = colorPickerParse(swatch.value, hsva.h);
            const swatchHex = parsed ? colorPickerToHex(parsed) : swatch.value;
            const on = swatchHex === hex;
            return (
              <button
                key={swatch.value}
                type="button"
                disabled={disabled || !parsed}
                aria-label={swatch.label ?? swatchHex}
                aria-pressed={on}
                onClick={() => parsed && commit(parsed)}
                className={`grid size-7 place-items-center rounded-full transition-shadow disabled:cursor-not-allowed ${ring} ${on ? "shadow-[inset_0_0_0_2px_var(--kiln-ink)]" : ""}`}
              >
                <motion.span animate={{ scale: on ? 0.72 : 1 }} transition={reduce ? { duration: 0 } : springs.snap} className="grid">
                  <Chip color={swatch.value} className="size-6" />
                </motion.span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  if (inline) {
    return (
      <div
        {...cardSkin?.host}
        {...rest}
        ref={setRoot}
        role="group"
        aria-label={rest["aria-label"] ?? label}
        className={`w-full max-w-80 rounded-panel bg-panel p-3 text-ink shadow-resting ${className}`}
      >
        {cardSkin?.layer}
        {renderBody()}
        <FormValue name={name} value={hex} form={form} disabled={disabled} />
      </div>
    );
  }

  return (
    <div {...rest} ref={setRoot} className={`inline-flex ${className}`}>
      <FormValue name={name} value={hex} form={form} disabled={disabled} />
      <Popover
        portal
        align="start"
        width={280}
        aria-label={named(t.picker)}
        open={open}
        onOpenChange={setOpen}
        initialFocus={areaThumbRef}
        disabled={disabled}
        trigger={
          <button
            type="button"
            disabled={disabled}
            className={`inline-flex h-10 items-center gap-2.5 rounded-control bg-panel py-1 ps-1.5 pe-3.5 text-start shadow-control transition-colors hover:bg-inset disabled:cursor-not-allowed disabled:opacity-50 ${ringBase} focus-visible:ring-offset-2 focus-visible:ring-offset-page`}
          >
            <Chip color={css} className="size-7" />
            <span className="grid leading-tight">
              <span className="text-caption text-ink-muted">{label}</span>
              <span className="text-label font-medium tabular-nums text-ink">{hex}</span>
            </span>
          </button>
        }
      >
        {(api) => renderBody(api.close)}
      </Popover>
    </div>
  );
}
