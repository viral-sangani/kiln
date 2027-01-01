/*!
 * Kiln · Porcelain · Usage meter
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/usage-meter/usage-meter.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module; categories take the chart series colours (viz-1 to
 * viz-5) instead of steps of the accent, so each one keeps 3:1 against the track; numbers roll with the kit's shared
 * roll and labels swap with the family's shared swap instead of Arc's own wheels; the shared surface-size spring for
 * the status badge; the motion tokens. Kept from Arc: segments that re-flow on one spring each and push each other
 * along, the limit marker and the hatched overage, the legend as the keyboard path (arrows, Home, End, a press that
 * pins and Escape that unpins), and an announcement only when the status changes.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, motionValue, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { CircleAlert, TriangleAlert } from "lucide-react";
import { fillLabel, isRtl } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";
import { GuidanceSwap, useGuidanceHydrated, useGuidanceObserveSize, useGuidanceSize } from "../../../../core/guidance.js";

export interface UsageMeterSegment {
  /** Stable identity. Keep it while the value changes, so the segment re-flows instead of being replaced, e.g. "media". */
  id: string;
  /** The category, e.g. "Photos and video". */
  label: string;
  /** How much it uses, in the meter's unit, e.g. 42.6. */
  value: number;
}

/** ok: comfortably under; near: at or past `warnAt` of the limit; over: past the limit. */
export type UsageMeterStatus = "ok" | "near" | "over";

export interface UsageMeterProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** What is measured, e.g. "Workspace storage". */
  label: string;
  /** What uses the allowance, in display order. Up to five read clearly, e.g. [{ id: "docs", label: "Documents", value: 12.4 }]. */
  segments: UsageMeterSegment[];
  /** The plan limit, in the same unit, e.g. 100. */
  limit: number;
  /** The unit after each number, e.g. "GB" or "seats". */
  unit?: string;
  /** Digits after the decimal point, e.g. 1 for 42.6 GB or 0 for seats. */
  decimals?: number;
  /** The legend's name for the space left, e.g. "Free". */
  freeLabel?: string;
  /** The legend's name for the overage, e.g. "Over limit". */
  overLabel?: string;
  /** The share of the limit at which it warns that it is almost full, e.g. 0.9. */
  warnAt?: number;
  /** Formats the numbers, e.g. "de-DE" for 42,6 GB. */
  locale?: string;
  /** The meter's other words; `{amount}`, `{limit}`, `{unit}`, `{name}` and `{share}` are filled in. */
  labels?: Partial<UsageMeterLabels>;
}

/** Every word UsageMeter writes itself. `{unit}` comes with a trailing space when there is one. */
export interface UsageMeterLabels {
  /** "{unit}of {limit} used": the caption beside the headline. */
  used: string;
  /** "{unit}free": the caption while a category or the free share is pointed at. */
  free: string;
  /** "{unit}over the limit" */
  overLimit: string;
  /** "{unit}in {name} · {share}% of plan": the caption for a category. */
  inCategory: string;
  /** "{amount} over": the badge past the limit. */
  badgeOver: string;
  /** "Almost full": the badge near the limit. */
  badgeNear: string;
  /** "{amount} free": the badge under the limit. */
  badgeFree: string;
  /** "{name}: {amount} of {limit} used.": the bar's name, before one of the next three. */
  summary: string;
  /** "Over the limit by {amount}." */
  summaryOver: string;
  /** "{amount} free." */
  summaryFree: string;
  /** "{amount} free, almost full." */
  summaryNear: string;
  /** "Over the plan limit by {amount}.": announced when the status changes. */
  announceOver: string;
  /** "Almost full. {amount} free.": announced. */
  announceNear: string;
  /** "Under the limit. {amount} free.": announced. */
  announceOk: string;
  /** "{amount} of {limit} used": the headline as screen readers hear it. */
  usedOf: string;
  /** "{name} by category": the legend's name. */
  byCategory: string;
}

/** The meter's own words, in English. */
export const usageMeterLabels: UsageMeterLabels = {
  used: "{unit}of {limit} used",
  free: "{unit}free",
  overLimit: "{unit}over the limit",
  inCategory: "{unit}in {name} · {share}% of plan",
  badgeOver: "{amount} over",
  badgeNear: "Almost full",
  badgeFree: "{amount} free",
  summary: "{name}: {amount} of {limit} used.",
  summaryOver: "Over the limit by {amount}.",
  summaryFree: "{amount} free.",
  summaryNear: "{amount} free, almost full.",
  announceOver: "Over the plan limit by {amount}.",
  announceNear: "Almost full. {amount} free.",
  announceOk: "Under the limit. {amount} free.",
  usedOf: "{amount} of {limit} used",
  byCategory: "{name} by category",
};

/** The status of `total` against `limit`. */
export function usageMeterStatus(total: number, limit: number, warnAt = 0.9): UsageMeterStatus {
  return total > limit ? "over" : total >= limit * warnAt ? "near" : "ok";
}

/** A segment stops two pixels short of the next, so neighbours read apart without an outline. */
const GAP = 2;
const SERIES = ["bg-viz-1", "bg-viz-2", "bg-viz-3", "bg-viz-4", "bg-viz-5"] as const;
const series = (index: number) => SERIES[index % SERIES.length]!;

const BADGE: Record<UsageMeterStatus, string> = {
  ok: "bg-tint text-ink-muted",
  near: "bg-caution-wash text-caution-ink",
  over: "bg-critical-wash text-critical-ink",
};

const pop = (reduce: boolean) =>
  reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } }, transition: { duration: durations.fast } }
    : {
        initial: { opacity: 0, scale: 0.6, filter: "blur(2px)" },
        animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, scale: 0.6, filter: "blur(2px)", transition: { duration: durations.instant } },
        transition: { scale: springs.snap, opacity: { duration: durations.fast }, filter: { duration: durations.fast } },
      };

/** The plan status as a compact mark: its width springs to each new message and a warning icon grows in beside the words. */
function StatusBadge({ status, text, reduce }: { status: UsageMeterStatus; text: string; reduce: boolean }) {
  const inner = useRef<HTMLSpanElement>(null);
  const size = useGuidanceSize(reduce);
  useGuidanceObserveSize(inner, size.report);
  const Icon = status === "over" ? TriangleAlert : CircleAlert;
  return (
    <motion.span style={{ width: size.width }} className={`inline-flex h-7 shrink-0 justify-end overflow-hidden rounded-full text-caption font-medium leading-none transition-colors duration-200 ${BADGE[status]}`}>
      <span ref={inner} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {status !== "ok" && (
            <motion.span key={status} className="grid place-items-center" {...pop(reduce)}>
              <Icon aria-hidden size={14} strokeWidth={2} />
            </motion.span>
          )}
        </AnimatePresence>
        <GuidanceSwap text={text} reduce={reduce} />
      </span>
    </motion.span>
  );
}

function Segment({ index, amounts, span, width, highlight }: { index: number; amounts: MotionValue<number>[]; span: MotionValue<number>; width: MotionValue<number>; highlight: "on" | "off" | undefined }) {
  // Each segment starts where the ones before it end, so growth in one pushes the rest along in the same frame.
  const x = useTransform(() => {
    let start = 0;
    for (let at = 0; at < index; at++) start += amounts[at]!.get();
    return (start / span.get()) * width.get();
  });
  const scaleX = useTransform(() => {
    const w = width.get();
    if (!w) return 0;
    const size = (amounts[index]!.get() / span.get()) * w;
    const rest = w - x.get() - size;
    return Math.max(0, size - Math.min(GAP, size, Math.max(0, rest))) / w;
  });
  return <motion.span aria-hidden className={`absolute inset-0 transition-opacity duration-150 ${series(index)} ${highlight === "off" ? "opacity-30" : ""}`} style={{ x, scaleX, originX: 0 }} />;
}

/**
 * A meter for a fixed allowance, such as storage or seats: what takes the space, how much is left, and how close it is
 * to the limit. Past the limit the bar is struck through. Pointing at a part of the bar or the legend previews that
 * category in the headline; a press pins it.
 */
export function UsageMeter({
  label,
  segments,
  limit,
  unit = "",
  decimals = 1,
  freeLabel = "Free",
  overLabel = "Over limit",
  warnAt = 0.9,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: UsageMeterProps) {
  const reduce = useReduceMotion();
  const hydrated = useGuidanceHydrated();
  const trackRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const hatchId = `hatch${titleId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const round = (value: number) => Math.round(value * 10 ** decimals) / 10 ** decimals;
  const total = round(segments.reduce((sum, segment) => sum + segment.value, 0));
  const free = round(Math.max(0, limit - total));
  const over = round(Math.max(0, total - limit));
  const status = usageMeterStatus(total, limit, warnAt);
  const text = { ...usageMeterLabels, ...labels };
  const nf = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const nfWhole = new Intl.NumberFormat(locale, { maximumFractionDigits: decimals });
  const format = (value: number) => `${nf.format(value)}${unit ? ` ${unit}` : ""}`;
  const limitText = `${nfWhole.format(limit)}${unit ? ` ${unit}` : ""}`;

  // One motion value per segment id, kept across renders, so a changed value springs from where it is.
  const [store] = useState(() => new Map<string, MotionValue<number>>());
  const amounts = segments.map((segment) => {
    let value = store.get(segment.id);
    if (!value) {
      value = motionValue(0);
      store.set(segment.id, value);
    }
    return value;
  });
  const shownLimit = useMotionValue(limit);
  const width = useMotionValue(0);
  const used = useTransform(() => amounts.reduce((sum, amount) => sum + amount.get(), 0));
  // The bar spans the limit, or everything used once that is more; both follow their springs, so crossing is smooth.
  const span = useTransform(() => Math.max(shownLimit.get(), used.get(), 1e-6));
  const limitX = useTransform(() => Math.round((shownLimit.get() / span.get()) * width.get()));
  const overClip = useTransform(() => `inset(0 0 0 ${limitX.get() + GAP}px)`);
  // The limit marker and the hatch fade on a short tween whenever usage crosses the limit.
  const markerOpacity = useMotionValue(0);
  useEffect(() => {
    let past = used.get() > shownLimit.get();
    markerOpacity.jump(past ? 1 : 0);
    let fading: AnimationPlaybackControls | undefined;
    const check = () => {
      const next = used.get() > shownLimit.get();
      if (next === past) return;
      past = next;
      fading?.stop();
      if (reduce) markerOpacity.jump(next ? 1 : 0);
      else fading = animate(markerOpacity, next ? 1 : 0, { duration: durations.fast, ease: easings.out });
    };
    const stops = [used.on("change", check), shownLimit.on("change", check)];
    return () => {
      stops.forEach((stop) => stop());
      fading?.stop();
    };
  }, [markerOpacity, reduce, shownLimit, used]);

  useLayoutEffect(() => {
    const node = trackRef.current;
    if (!node) return;
    width.set(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => width.set(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);

  // Segments grow into place once, left to right; later changes re-flow every segment on one spring each.
  const values = segments.map((segment) => `${segment.id}:${segment.value}`).join("|");
  const revealed = useRef(false);
  useEffect(() => {
    if (!hydrated) return;
    const first = !revealed.current;
    revealed.current = true;
    const playing = segments.map((segment, index) => {
      const amount = store.get(segment.id);
      if (!amount || amount.get() === segment.value) return null;
      if (reduce) {
        amount.jump(segment.value);
        return null;
      }
      return animate(amount, segment.value, first ? { ...springs.glide, delay: index * 0.07 } : springs.glide);
    });
    return () => playing.forEach((p) => p?.stop());
    // `values` carries every segment id and value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, hydrated, reduce, store]);
  useEffect(() => {
    if (shownLimit.get() === limit) return;
    if (reduce) {
      shownLimit.jump(limit);
      return;
    }
    const playing = animate(shownLimit, limit, springs.glide);
    return () => playing.stop();
  }, [limit, reduce, shownLimit]);

  // Hover previews a category, focus previews it too, and a press pins it until pressed again or Escape.
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [roving, setRoving] = useState(0);
  const items = [
    ...segments.map((segment) => ({ id: segment.id, label: segment.label, value: segment.value })),
    { id: "free", label: status === "over" ? overLabel : freeLabel, value: status === "over" ? over : free },
  ];
  const active = hovered ?? focused ?? pinned;
  const activeItem = items.find((item) => item.id === active) ?? null;
  const legend = useRef<HTMLDivElement>(null);

  const idAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect?.width) return null;
    const from = isRtl(trackRef.current) ? rect.right - clientX : clientX - rect.left;
    const at = (from / rect.width) * Math.max(limit, total);
    // Past the limit the hatch stands for the overage, so pointing there highlights it.
    if (at > limit) return "free";
    let end = 0;
    for (const segment of segments) {
      end += segment.value;
      if (at <= end) return segment.id;
    }
    return "free";
  };
  const onTrackMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setHovered(idAt(event.clientX));
  };
  const onTrackTap = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    const id = idAt(event.clientX);
    setPinned((was) => (was === id ? null : id));
  };
  const onLegendKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      if (pinned) {
        event.preventDefault();
        setPinned(null);
      }
      return;
    }
    const next = ({ ArrowRight: roving + 1, ArrowDown: roving + 1, ArrowLeft: roving - 1, ArrowUp: roving - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + items.length) % items.length;
    setRoving(index);
    legend.current?.querySelectorAll<HTMLButtonElement>("button")[index]?.focus();
  };

  // The headline counts up from zero once, then rolls the way the number moved.
  const headline = hydrated ? (activeItem ? activeItem.value : total) : 0;
  const [trend, setTrend] = useState({ value: headline, direction: 1 as 1 | -1 });
  if (trend.value !== headline) setTrend({ value: headline, direction: headline > trend.value ? 1 : -1 });
  const share = activeItem ? Math.round((activeItem.value / limit) * 100) : 0;
  const unitLead = unit ? `${unit} ` : "";
  const caption = !activeItem
    ? fillLabel(text.used, { unit: unitLead, limit: limitText })
    : activeItem.id === "free"
      ? fillLabel(status === "over" ? text.overLimit : text.free, { unit: unitLead })
      : fillLabel(text.inCategory, { unit: unitLead, name: activeItem.label, share });
  const badge = status === "over" ? fillLabel(text.badgeOver, { amount: format(over) }) : status === "near" ? text.badgeNear : fillLabel(text.badgeFree, { amount: format(free) });
  const summary = `${fillLabel(text.summary, { name: label, amount: format(total), limit: limitText })} ${segments.map((segment) => `${segment.label} ${format(segment.value)}`).join(", ")}. ${status === "over" ? fillLabel(text.summaryOver, { amount: format(over) }) : fillLabel(status === "near" ? text.summaryNear : text.summaryFree, { amount: format(free) })}`;
  // Status changes are announced, and so is a growing overage; routine changes inside a status stay quiet.
  const notice = status === "over" ? `over:${over}` : status;
  const [announced, setAnnounced] = useState({ notice, message: "" });
  if (announced.notice !== notice) {
    setAnnounced({ notice, message: fillLabel(status === "over" ? text.announceOver : status === "near" ? text.announceNear : text.announceOk, { amount: format(status === "over" ? over : free) }) });
  }
  const highlight = (id: string) => (active ? (active === id ? "on" : "off") : undefined);

  return (
    <div {...rest} role="group" aria-labelledby={titleId} data-status={status} className={`@container/meter grid min-w-0 gap-4 text-ink ${className}`}>
      <div className="flex min-h-7 min-w-0 items-center justify-between gap-3">
        <span id={titleId} className="min-w-0 text-body-lg font-medium leading-6 text-ink text-balance">
          {label}
        </span>
        <StatusBadge status={status} text={badge} reduce={reduce} />
      </div>
      <p className="m-0 flex min-w-0 items-baseline gap-2">
        <span className="sr-only">
          {fillLabel(text.usedOf, { amount: format(total), limit: limitText })}
        </span>
        <span aria-hidden className="shrink-0 text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums">
          <MicroActionsRoll text={nf.format(headline)} direction={trend.direction > 0 ? "up" : "down"} align="end" reduce={reduce} />
        </span>
        <span aria-hidden className="min-w-0 flex-1 text-body leading-5 text-ink-muted">
          <GuidanceSwap text={caption} reduce={reduce} truncate />
        </span>
      </p>
      {/* Mirrored right to left, so the bar runs the way its legend reads. */}
      <div className="relative py-[5px] rtl:-scale-x-100">
        <div
          ref={trackRef}
          role="img"
          aria-label={summary}
          onPointerMove={onTrackMove}
          onPointerLeave={() => setHovered(null)}
          onPointerUp={onTrackTap}
          className="relative isolate h-3.5 overflow-hidden rounded-full bg-rail [-webkit-tap-highlight-color:transparent]"
        >
          {segments.map((segment, index) => (
            <Segment key={segment.id} index={index} amounts={amounts} span={span} width={width} highlight={highlight(segment.id)} />
          ))}
          {/* Past the limit the bar is struck through: the overflow keeps its colours, hatched so it reads as over without colour. */}
          <motion.svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 size-full" style={{ clipPath: overClip, opacity: markerOpacity }}>
            <defs>
              <pattern id={hatchId} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width={2.5} height={6} className="fill-panel dark:fill-float" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" className={`fill-critical transition-opacity duration-150 ${highlight("free") === "on" ? "opacity-100" : "opacity-0"}`} />
            <rect width="100%" height="100%" fill={`url(#${hatchId})`} />
          </motion.svg>
        </div>
        <motion.span aria-hidden className="pointer-events-none absolute -left-px bottom-0 top-0 w-0.5 rounded-[1px] bg-ink" style={{ x: limitX, opacity: markerOpacity }} />
      </div>
      <div ref={legend} role="group" aria-label={fillLabel(text.byCategory, { name: label })} onKeyDown={onLegendKey} className="-mx-2 grid grid-cols-1 gap-0.5 @min-[34rem]/meter:grid-cols-[repeat(auto-fit,minmax(108px,1fr))]">
        {items.map((item, index) => {
          const warning = item.id === "free" && status === "over";
          const lit = highlight(item.id);
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={pinned === item.id}
              aria-label={`${item.label}, ${format(item.value)}`}
              tabIndex={index === roving ? 0 : -1}
              onClick={() => {
                setRoving(index);
                setPinned((was) => (was === item.id ? null : item.id));
              }}
              onFocus={() => {
                setRoving(index);
                setFocused(item.id);
              }}
              onBlur={() => setFocused(null)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHovered(item.id);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setHovered(null);
              }}
              className={`grid min-w-0 justify-items-start gap-0.5 rounded-control-sm p-2 @max-[34rem]/meter:grid-cols-[minmax(0,1fr)_auto] @max-[34rem]/meter:items-center text-start outline-none transition-[background-color,opacity] duration-150 hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal aria-pressed:bg-tint ${lit === "off" ? "opacity-55" : ""}`}
            >
              <span className="flex min-w-0 max-w-full items-center gap-2 text-label leading-5 text-ink-muted">
                <span aria-hidden className="grid size-3 shrink-0 place-items-center">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {warning ? (
                      <motion.span key="alert" className="col-start-1 row-start-1 grid place-items-center text-critical-ink" {...pop(reduce)}>
                        <TriangleAlert size={12} strokeWidth={2} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="swatch"
                        className={`col-start-1 row-start-1 size-2.5 rounded-mini ${item.id === "free" ? "bg-rail shadow-[inset_0_0_0_1px_var(--kiln-ink-faint)]" : series(index)}`}
                        {...pop(reduce)}
                      />
                    )}
                  </AnimatePresence>
                </span>
                <span className="min-w-0 flex-1">
                  <GuidanceSwap text={item.label} reduce={reduce} truncate />
                </span>
              </span>
              <span className="flex items-baseline gap-1 ps-5 text-body-lg font-medium leading-6 text-ink tabular-nums">
                <MicroActionsRoll text={nf.format(item.value)} align="end" reduce={reduce} />
                {unit && <span className="text-label font-normal text-ink-muted">{unit}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announced.message}
      </p>
    </div>
  );
}
