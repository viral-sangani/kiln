/*!
 * Kiln · Porcelain · Stats band
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/stats-band.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/stats-band/stats-band.tsx and stats-band-world.ts @ 8302b52 (the visuals under each figure). Copyright (c) 2026 Elia Kuratli.
 * Also from UI Stacks, components/marketing/metric-strip.tsx @ 71248f2 (the strip variant: a compact row divided by
 * hairlines, with a change line under each number).
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: Metric strip folded in as variant="strip", with change lines; `locale`; native props and a ref.
 * Also: a stat's `visual` draws a small chart under its number (a trend, an uptime strip, a histogram or a dotted
 * world) once it starts counting, tinted with the data colour on hover; Metric strip folded in as `variant="strip"`;
 * deltas as percent numbers with a good direction, as in Stat card; numbers in a `locale`; native section props.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useMemo, useRef, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { animate, motion, useInView } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { CONTENT_WORLD, CONTENT_WORLD_LAND, contentWorldNearestLand } from "../../../../core/content-blocks.js";

/**
 * A small chart under a stat that backs up its number. It draws in after the number has started counting.
 * - `trend`: a sparkline of a series, oldest first, e.g. twelve monthly totals.
 * - `uptime`: one bar per day as a percentage; a day with downtime is shorter and darker.
 * - `distribution`: a histogram of equal bins across 0 to `max`, darker below `marker` (e.g. the median).
 * - `map`: a dotted world with a dot lit for each [longitude, latitude] point.
 */
export type StatsBandVisual =
  | { kind: "trend"; values: number[] }
  | { kind: "uptime"; days: number[] }
  | { kind: "distribution"; bins: number[]; max: number; marker: number }
  | { kind: "map"; points: [number, number][] };

export interface BandStat {
  /** The number it counts up to. */
  value: number;
  /** The short label under the number. */
  label: ReactNode;
  /** One quieter line under the label, e.g. where the number comes from. */
  detail?: ReactNode;
  /** Text before and after the number, e.g. "$" and "M". */
  prefix?: string;
  suffix?: string;
  /** Digits after the decimal point. Default 0. */
  decimals?: number;
  /** Change against the previous period in percent, e.g. 12.4 or -3. Its sign picks the arrow. */
  delta?: number;
  /** Replaces the delta's own text ("+12.4%"), e.g. "+0.4 pts". */
  deltaLabel?: string;
  /** Which way is good news: "up" (default) for orders, "down" for waiting times. Sets green or red. */
  goodDirection?: "up" | "down";
  /** Muted text after the delta, e.g. "since spring". */
  comparison?: ReactNode;
  /** A small chart under the stat, e.g. { kind: "trend", values: [141, 148, 162, 171, 184, 203] }. It is decorative, so
   *  say what it shows in `detail` if it matters. */
  visual?: StatsBandVisual;
}

/** band: big numbers beside a heading, a hairline drawing above each; strip: a compact row of cells divided by hairlines. */
export type StatsBandVariant = "band" | "strip";

export interface StatsBandProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Three or four stats read best; they sit in one row on wide screens, two by two or stacked on narrow ones. */
  stats: BandStat[];
  /** The band with a heading beside it, or the compact strip. */
  variant?: StatsBandVariant;
  /** A small line above the heading. */
  eyebrow?: ReactNode;
  /** The heading on the left (on top when narrow). Leave it out for numbers only. */
  title?: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  /** Count-up length in ms. Default 1600. */
  duration?: number;
  /** Shows the final numbers without counting (also under reduced motion). */
  paused?: boolean;
  /** Formats the numbers and deltas, e.g. "de-DE" for 1.250 (default "en-US"). */
  locale?: string;
}

const noSubscribe = () => () => {};
// Values ease out long and soft, then settle (the kit's value curve).
const EASE = [0.22, 1, 0.36, 1] as const;

const fmt = (n: number, decimals = 0, locale = "en-US") => n.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** The number: counts from 0 once `run` turns true; written to the DOM so the band never re-renders per frame. */
function Count({ s, run, still, duration, delay, locale }: { s: BandStat; run: boolean; still: boolean; duration: number; delay: number; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const final = `${s.prefix ?? ""}${fmt(s.value, s.decimals, locale)}${s.suffix ?? ""}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paint = (n: number) => (el.textContent = `${s.prefix ?? ""}${fmt(n, s.decimals, locale)}${s.suffix ?? ""}`);
    if (still) return void paint(s.value);
    if (!run) return void paint(0);
    const c = animate(0, s.value, { duration: duration / 1000, delay: delay / 1000, ease: EASE, onUpdate: paint });
    return () => c.stop();
  }, [run, still, duration, delay, s.value, s.decimals, s.prefix, s.suffix, locale]);

  return (
    <>
      <span ref={ref} aria-hidden className="tabular-nums">
        {final}
      </span>
      <span className="sr-only">{final}</span>
    </>
  );
}

/** The change line: an arrow by its sign, green when it is good news and red when it is not, and the comparison. */
function Delta({ s, locale }: { s: BandStat; locale: string }) {
  if (s.delta === undefined && !s.deltaLabel) return null;
  const delta = s.delta ?? 0;
  const good = delta === 0 ? null : (delta > 0) === ((s.goodDirection ?? "up") === "up");
  const text = s.deltaLabel ?? new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 }).format(delta / 100);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 text-label leading-5 tabular-nums">
      <span className={`inline-flex items-center gap-0.5 font-medium ${good === null ? "text-ink-muted" : good ? "text-positive-ink" : "text-critical-ink"}`}>
        {delta > 0 && <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden className="shrink-0" />}
        {delta < 0 && <ArrowDownRight size={14} strokeWidth={1.5} aria-hidden className="shrink-0" />}
        <span dir="ltr">{text}</span>
      </span>
      {s.comparison && <span className="text-ink-muted">{s.comparison}</span>}
    </span>
  );
}

interface DrawProps {
  /** True once the band is in view. */
  shown: boolean;
  /** No transitions: reduced motion, `paused`, or before hydration. */
  still: boolean;
  /** When to start drawing, in ms. */
  start: number;
}

/** A visual opens from the left once shown. It hides at once, so it only ever animates in. */
const wipe = ({ shown, still, start }: DrawProps) => ({
  clipPath: shown ? "inset(0 -4px 0 0)" : "inset(0 100% 0 0)",
  transition: shown && !still ? `clip-path 1100ms var(--kiln-ease-in-out) ${start}ms` : "none",
});

function Trend({ values, ...draw }: { values: number[] } & DrawProps) {
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values.map((v, i) => [values.length > 1 ? (i / (values.length - 1)) * 100 : 100, 36 - ((v - min) / span) * 32] as const);
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const [endX, endY] = points.at(-1) ?? [100, 20];
  const settle = draw.start + 1000;
  return (
    <div className="relative mr-[3px] h-full">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="block size-full overflow-visible" style={wipe(draw)}>
        <path d={`${line} L100 40 L0 40 Z`} className="fill-rail-strong opacity-30 transition-colors group-hover/stat:fill-viz-1" />
        <path d={line} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-ink-muted transition-colors group-hover/stat:stroke-viz-1" />
      </svg>
      <span
        className="absolute -ml-[3.5px] -mt-[3.5px] size-[7px] rounded-full bg-ink-muted shadow-[0_0_0_2px_var(--kiln-panel)] group-hover/stat:bg-viz-1"
        style={{
          left: `${endX}%`,
          top: `${(endY / 40) * 100}%`,
          opacity: draw.shown ? 1 : 0,
          transform: draw.shown ? "none" : "scale(0.3)",
          transition: draw.shown && !draw.still ? `opacity 320ms ${settle}ms, transform 400ms var(--kiln-ease-out) ${settle}ms` : "none",
        }}
      />
    </div>
  );
}

/** Bars that grow from the baseline left to right. Dense ones (a day each) carve their gap out of their own slot. */
function Bars({ bars, dense, shown, still, start }: { bars: { height: number; ink: boolean }[]; dense?: boolean } & DrawProps) {
  return (
    <div className={`flex items-end ${dense ? "h-[56%]" : "h-full gap-[3px]"}`}>
      {bars.map((bar, j) => (
        <span
          key={j}
          className={`h-full min-w-0 flex-1 origin-bottom ${dense ? "[clip-path:inset(0_22%_0_22%)]" : "rounded-micro"} ${
            bar.ink ? "bg-ink-muted group-hover/stat:bg-viz-1" : "bg-rail-strong group-hover/stat:bg-viz-1/40"
          }`}
          style={{
            transform: `scaleY(${shown ? bar.height : 0})`,
            transition: shown && !still ? `background-color 200ms, transform 560ms var(--kiln-ease-out) ${start + (j / bars.length) * 420}ms` : "none",
          }}
        />
      ))}
    </div>
  );
}

function WorldMap({ points, ...draw }: { points: [number, number][] } & DrawProps) {
  const lit = useMemo(() => new Set(points.map(([lon, lat]) => contentWorldNearestLand(lon, lat))), [points]);
  const { columns, rows } = CONTENT_WORLD;
  const at = (i: number) => ({ cx: (i % columns) + 0.5, cy: Math.floor(i / columns) + 0.5 });
  return (
    <div className="flex h-full">
      <svg viewBox={`0 0 ${columns} ${rows}`} className="block aspect-[80/30] h-full w-auto overflow-visible" style={wipe(draw)}>
        {CONTENT_WORLD_LAND.map((land, i) => (land && !lit.has(i) ? <circle key={i} {...at(i)} r={0.3} className="fill-rail-strong group-hover/stat:fill-viz-1/40" /> : null))}
        {[...lit].map((i) => (
          <circle key={i} {...at(i)} r={0.5} className="fill-ink-muted group-hover/stat:fill-viz-1" />
        ))}
      </svg>
    </div>
  );
}

function Visual({ visual, ...draw }: { visual: StatsBandVisual } & DrawProps) {
  switch (visual.kind) {
    case "trend":
      return <Trend values={visual.values} {...draw} />;
    case "uptime":
      return <Bars dense bars={visual.days.map((d) => ({ height: Math.min(1, Math.max(0.3, 1 - (100 - d) * 0.7)), ink: d < 100 }))} {...draw} />;
    case "distribution": {
      const peak = Math.max(...visual.bins) || 1;
      const width = visual.max / visual.bins.length;
      return <Bars bars={visual.bins.map((n, i) => ({ height: Math.max(0.04, n / peak), ink: i * width < visual.marker }))} {...draw} />;
    }
    case "map":
      return <WorldMap points={visual.points} {...draw} />;
  }
}

/**
 * Big numbers for a landing page. The band puts an optional heading on the left and three or four stats on the right;
 * the first time it scrolls into view each number counts up in turn while a hairline above it draws across, so the eye
 * follows the row. The strip is the compact form: a row of cells divided by hairlines, for under a hero or inside a
 * page. Numbers use tabular figures, so nothing jitters while they count. A stat can carry a change line (a percent
 * delta, green or red by which way is good) and a small chart (a trend, an uptime strip, a histogram or a dotted world)
 * that draws in once its number is counting and takes the data colour while the stat is hovered.
 */
export function StatsBand({
  stats,
  variant = "band",
  eyebrow,
  title,
  description,
  duration = 1600,
  paused = false,
  locale = "en-US",
  className = "",
  ref,
  ...rest
}: StatsBandProps) {
  const cardSkin = useSkin("card", "raised");
  const reduce = useReduceMotion();
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const root = useRef<HTMLElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const still = paused || reduce || !mounted;
  const n = stats.length;
  const head = Boolean(title || eyebrow || description);
  const strip = variant === "strip";
  const step = strip ? 90 : 140;
  const withVisuals = stats.some((s) => s.visual);
  const cols = strip
    ? n >= 4
      ? "grid-cols-1 @[18rem]:grid-cols-2 @3xl:grid-cols-4"
      : n === 3
        ? "grid-cols-1 @xl:grid-cols-3"
        : n === 2
          ? "grid-cols-1 @[18rem]:grid-cols-2"
          : "grid-cols-1"
    : n >= 4
      ? "grid-cols-1 @[22rem]:grid-cols-2 @4xl:grid-cols-4"
      : n === 3
        ? "grid-cols-1 @2xl:grid-cols-3"
        : "grid-cols-1 @[22rem]:grid-cols-2";
  // The strip's hairlines per layout: stacked rows get a top line, side-by-side cells one at their start (1 × 4, 2 × 2
  // or stacked).
  const line = (i: number) => {
    if (i === 0) return "";
    if (n >= 4) return i === 1 ? "border-t @[18rem]:border-t-0 @[18rem]:border-s" : i === 3 ? "border-t @[18rem]:border-s @3xl:border-t-0" : "border-t @3xl:border-t-0 @3xl:border-s";
    if (n === 3) return "border-t @xl:border-t-0 @xl:border-s";
    return "border-t @[18rem]:border-t-0 @[18rem]:border-s";
  };

  const heading = head && (
    <div className={`flex shrink-0 flex-col gap-2 ${strip ? "px-5 pt-5 @3xl:px-6 @3xl:pt-6" : "max-w-[360px] @5xl:w-[300px]"}`}>
      {eyebrow && <p className="text-label font-medium leading-5 text-ink-muted">{eyebrow}</p>}
      {title && <h2 className={`text-balance font-medium text-ink ${strip ? "text-title leading-7 tracking-[-0.015em]" : "text-heading leading-8 tracking-[-0.02em]"}`}>{title}</h2>}
      {description && <p className="text-pretty text-body leading-5 text-ink-muted">{description}</p>}
    </div>
  );

  if (strip)
    return (
      <section {...cardSkin?.host} {...rest} ref={setRoot} className={`@container w-full overflow-hidden rounded-panel bg-panel shadow-resting ${className}`}>
        {cardSkin?.layer}
        {heading}
        <dl className={`grid ${cols}`}>
          {stats.map((s, i) => (
            <div key={i} className={`group/stat flex min-w-0 flex-col border-[color-mix(in_srgb,var(--kiln-ink)_9%,transparent)] px-5 py-5 @3xl:px-6 @3xl:py-6 ${line(i)}`}>
              <dt className="order-2 mt-1 text-body leading-5 text-ink-muted">{s.label}</dt>
              <dd className="order-1 text-display font-medium leading-10 tracking-[-0.03em] text-ink @3xl:text-display-lg @3xl:leading-[44px]">
                <Count s={s} run={inView} still={still} duration={duration} delay={i * step} locale={locale} />
              </dd>
              {(s.delta !== undefined || s.deltaLabel) && (
                <dd className="order-3 mt-2">
                  <Delta s={s} locale={locale} />
                </dd>
              )}
              {s.detail && <dd className="order-4 mt-1 text-pretty text-label leading-5 text-ink-muted">{s.detail}</dd>}
              {withVisuals && (
                <dd aria-hidden className="order-5 mt-auto flex h-16 flex-col justify-end pt-5">
                  {s.visual && <Visual visual={s.visual} shown={still || inView} still={still} start={i * step + duration * 0.45} />}
                </dd>
              )}
            </div>
          ))}
        </dl>
      </section>
    );

  return (
    <section {...cardSkin?.host} {...rest} ref={setRoot} className={`@container w-full rounded-panel bg-panel p-6 shadow-resting @3xl:p-8 ${className}`}>
      {cardSkin?.layer}
      <div className={`flex flex-col gap-8 ${head ? "@5xl:flex-row @5xl:items-end @5xl:gap-12" : ""}`}>
        {heading}
        <dl className={`grid min-w-0 flex-1 gap-x-8 gap-y-8 ${cols}`}>
          {stats.map((s, i) => (
            <div key={i} className="group/stat relative flex min-w-0 flex-col pt-5">
              {/* The hairline: a soft track with an ink line that draws across as the number counts. */}
              <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-rail" />
              <motion.span
                aria-hidden
                className="absolute inset-x-0 top-0 h-px origin-left bg-ink rtl:origin-right"
                initial={false}
                animate={{ scaleX: still || inView ? 1 : 0 }}
                transition={still ? { duration: 0 } : { duration: duration / 1000, delay: (i * step) / 1000, ease: EASE }}
              />
              <dt className="order-2 mt-2 text-body-lg font-medium leading-5 text-ink">{s.label}</dt>
              <dd className="order-1 text-[44px] font-medium leading-[52px] tracking-[-0.04em] text-ink @4xl:text-[52px] @4xl:leading-[60px]">
                <Count s={s} run={inView} still={still} duration={duration} delay={i * step} locale={locale} />
              </dd>
              {(s.delta !== undefined || s.deltaLabel) && (
                <dd className="order-3 mt-1">
                  <Delta s={s} locale={locale} />
                </dd>
              )}
              {s.detail && <dd className="order-4 mt-1 text-pretty text-label leading-5 text-ink-muted">{s.detail}</dd>}
              {/* Visuals share the bottom row, all one height, so they line up whatever the copy above them does. */}
              {withVisuals && (
                <dd aria-hidden className="order-5 mt-auto flex h-20 flex-col justify-end pt-6">
                  {s.visual && <Visual visual={s.visual} shown={still || inView} still={still} start={i * step + duration * 0.45} />}
                </dd>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
