/*!
 * Kiln · Porcelain · Compare bars
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/charts/compare-bars.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the cards' minimum widths never exceed the container, and the header and total rows wrap (reflow fix at
 * 320 px).
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export interface CompareBarsPeriod {
  /** Unique id, e.g. "this-week". */
  id: string;
  /** Segmented control text, e.g. "This week". */
  label: string;
  /** Under the title, e.g. "Nov 2 – 8". */
  range?: string;
  /** One value per slot; null marks a day still to come, drawn as a stub. */
  values: (number | null)[];
  /** Long names per slot for the tooltip and the Biggest day tile, e.g. "Tue, Nov 3". */
  days?: string[];
}

/** Every word Compare bars writes or reads out. `{title}`, `{count}` and the rest are filled in. */
export const compareBarsLabels = {
  /** The first tile's title. */
  biggest: "Biggest day",
  /** The second tile's title. */
  average: "Daily average",
  /** Under the total once every day has a value. */
  complete: "in total · {length} days",
  /** Under the total while days are still to come. */
  partial: "so far · {count} of {length} days",
  /** Under the average. */
  over: "over {count} days",
  /** Under the average while days are still to come. */
  overSoFar: "over {count} days so far",
  /** Under the first tile before any day has a value. */
  noDays: "No days yet",
  /** A day still to come, as screen readers hear it. */
  notYet: "not yet",
  /** Read after the biggest day's value. */
  peak: "biggest day",
  /** The change against the earlier period. */
  versus: "{change} vs {period}",
  /** The change against the same days of the earlier period, read out after a switch. */
  versusSame: "{change} vs the same {count} days {period}",
  /** The dashed outline's key when the earlier period has no label. */
  earlier: "Earlier",
  /** Names the period switch. */
  periods: "{title} period",
};

export type CompareBarsLabels = typeof compareBarsLabels;

export interface CompareBarsProps extends Omit<ComponentProps<"div">, "children" | "title" | "defaultValue"> {
  /** Card title, e.g. "Spending". */
  title: string;
  /** Short axis names, one per slot, e.g. Mon … Sun. */
  categories: string[];
  /** Two (or more) periods to flip between. */
  periods: CompareBarsPeriod[];
  /** The period shown (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Formats the total, the bars' values and the tiles, e.g. (v) => `${v} mm`. Default: the locale's number. */
  format?: (value: number) => string;
  /** The line under the total, e.g. "spent so far · 4 of 7 days". Gets the counts and whether the period is complete. */
  describe?: (info: { count: number; length: number; complete: boolean }) => string;
  /** Biggest day and Daily average tiles next to the card (default true). */
  stats?: boolean;
  /** Compare with the next (earlier) period in `periods`: a change line by the total over the same days, dashed outlines
   *  over every day (to-come days too), and the other period's figure at the foot of each tile. Default false. */
  compare?: boolean;
  /** Bar area height in px (default 120); 16 px of tooltip room is added above it (the tooltip may float over the header). */
  height?: number;
  /** Replaces any of the words the card writes, e.g. `{ biggest: "Wettest day" }`. */
  labels?: Partial<CompareBarsLabels>;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). The days keep running left to right on a right-to-left page. */
  locale?: string;
}

const ease = [0.22, 1, 0.36, 1] as const;
const spring = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const card = "rounded-panel bg-panel p-5 shadow-resting";

/** Counts from the last shown number to the new one. */
function Rolling({ value, format, reduce }: { value: number; format: (v: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.6,
      ease,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <>{format(shown)}</>;
}

/** The other period's figure at the foot of a tile. */
function TileFoot({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-auto pt-4">
      <p className="flex items-center justify-between gap-3 border-t border-line-soft pt-3 text-label leading-5">
        <span className="truncate text-ink-muted">{label}</span>
        <span className="shrink-0 font-medium tabular-nums text-ink">{value}</span>
      </p>
    </div>
  );
}

const keyAt = chartKey;

export function CompareBars({
  title,
  categories: labels,
  periods,
  value: valueProp,
  defaultValue,
  onValueChange,
  format: formatProp,
  describe: describeProp,
  stats = true,
  compare = false,
  height = 120,
  labels: words,
  locale = "en-US",
  className = "",
  ...rest
}: CompareBarsProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const text = { ...compareBarsLabels, ...words };
  const format = formatProp ?? ((v: number) => v.toLocaleString(locale, { maximumFractionDigits: 2 }));
  const describe =
    describeProp ?? (({ count, length, complete }: { count: number; length: number; complete: boolean }) => fillLabel(complete ? text.complete : text.partial, { count, length }));
  const [own, setOwn] = useState(defaultValue ?? periods[0]?.id);
  const current = valueProp ?? own;
  const period = periods.find((p) => p.id === current) ?? periods[0];
  // Only a switch the user made is read out, never the first render.
  const [picked, setPicked] = useState(false);
  const select = (id: string) => {
    if (valueProp === undefined) setOwn(id);
    setPicked(true);
    onValueChange?.(id);
  };

  const plotRef = useRef<HTMLDivElement>(null);
  const inView = useInView(plotRef, { once: true, amount: 0.4 });
  const grown = inView || reduce;
  const [active, setActive] = useState<number | null>(null);
  useClearOnTapAway(plotRef, active !== null, () => setActive(null));
  const [focusIndex, setFocusIndex] = useState(0);
  const bars = useRef<(HTMLDivElement | null)[]>([]);

  const values = period.values;
  const known = values.filter((v): v is number => v !== null);
  const total = known.reduce((a, b) => a + b, 0);
  const top = Math.max(1, ...periods.flatMap((p) => p.values.filter((v): v is number => v !== null)));
  const peak = known.length ? values.indexOf(Math.max(...known)) : -1;
  const average = known.length ? total / known.length : 0;
  const complete = known.length === values.length;
  const dayName = (i: number) => period.days?.[i] ?? labels[i];

  // The period compared against: the next one in the list (the earlier one), else the one before it for the tiles.
  const index = periods.indexOf(period);
  const earlier = compare ? periods[index + 1] : undefined;
  const other = compare ? (earlier ?? periods[index - 1]) : undefined;
  const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const sum = (list: (number | null)[]) => list.reduce<number>((a, b) => a + (b ?? 0), 0);
  const otherKnown = other ? other.values.filter((v): v is number => v !== null) : [];
  const otherPeak = otherKnown.length ? Math.max(...otherKnown) : null;
  const otherAverage = otherKnown.length ? sum(otherKnown) / otherKnown.length : null;
  // The change line compares the same days: as many as this period has so far.
  const delta = earlier ? total - sum(earlier.values.slice(0, known.length)) : null;
  const sign = (v: number) => (v >= 0 ? "+" : "−");
  const deltaShort = delta === null ? "" : fillLabel(text.versus, { change: `${sign(delta)}${format(Math.abs(delta))}`, period: lower(earlier!.label) });
  const deltaText =
    delta === null
      ? ""
      : fillLabel(complete ? text.versus : text.versusSame, { change: `${sign(delta)}${format(Math.abs(delta))}`, count: known.length, period: lower(earlier!.label) });
  const describeText = describe({ count: known.length, length: values.length, complete });

  const move = (to: number) => {
    const next = Math.max(0, Math.min(labels.length - 1, to));
    setFocusIndex(next);
    bars.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? labels.length - 1 : null;
    if (to !== null) {
      e.preventDefault();
      move(to);
    } else if (e.key === "Escape") setActive(null);
  };
  const onSegKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = periods.findIndex((p) => p.id === period.id);
    // The switch follows the writing direction: on a right-to-left page the left arrow moves on.
    const forward = (e.key === "ArrowRight") !== (e.currentTarget.closest("[dir]")?.getAttribute("dir") === "rtl");
    const next = periods[(i + (forward ? 1 : periods.length - 1)) % periods.length];
    select(next.id);
    (e.currentTarget.parentElement?.querySelector(`[data-id="${CSS.escape(next.id)}"]`) as HTMLElement | null)?.focus();
  };

  const swap = reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } } : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 } };

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-wrap items-stretch gap-4 ${className}`}>
      <div className={`${card} flex min-w-[min(280px,100%)] flex-[2_1_360px] flex-col`}>
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>
            <div className="relative mt-0.5 h-5 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p key={period.id} {...swap} transition={spring} className="text-label leading-5 text-ink-muted">
                  {period.range}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
          <div role="radiogroup" aria-label={fillLabel(text.periods, { title })} className="flex h-8 min-w-0 max-w-full items-center rounded-full bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] p-0.5 dark:bg-black/25">
            {periods.map((p) => {
              const on = p.id === period.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  data-id={p.id}
                  onClick={() => select(p.id)}
                  onKeyDown={onSegKey}
                  className={`relative h-7 min-w-0 max-w-full truncate rounded-full px-3 text-label font-medium leading-5 transition-colors duration-150 ${ring} ${on ? "text-ink" : "text-ink-muted hover:text-ink"}`}
                >
                  {on && (
                    <motion.span
                      layoutId={`${uid}-period-pill`}
                      transition={reduce ? { duration: 0 } : spring}
                      className="absolute inset-0 rounded-full bg-panel shadow-button dark:bg-float"
                    />
                  )}
                  <span className="relative">{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-display font-medium leading-10 tracking-[-0.02em] text-ink tabular-nums">
            <Rolling value={total} format={format} reduce={reduce} />
          </p>
          <AnimatePresence mode="popLayout" initial={false}>
            {deltaShort && (
              <motion.span
                key={period.id}
                {...swap}
                transition={spring}
                className="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] px-2.5 text-caption font-medium leading-4 text-ink-muted tabular-nums"
              >
                <span aria-hidden>{deltaShort}</span>
                <span className="sr-only">{deltaText}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="relative h-5 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p key={period.id} {...swap} transition={spring} className="text-label leading-5 text-ink-muted">
              {describeText}
            </motion.p>
          </AnimatePresence>
        </div>
        {/* The rolling figure is not a live region; a switch reads the settled total once. */}
        <span className="sr-only" role="status" aria-live="polite">
          {picked ? `${format(total)} ${describeText}${deltaText ? `, ${deltaText}` : ""}, ${period.label}` : ""}
        </span>

        {/* A little room above the bars; the tallest bar's tooltip floats over the lines above (nothing clips it). */}
        <div ref={plotRef} dir="ltr" role="list" aria-label={`${title}, ${period.label}`} className="relative mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }} onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}>
          {labels.map((name, i) => {
            const v = values[i] ?? null;
            const isPeak = i === peak;
            const dim = active !== null && active !== i;
            const h = v === null ? 4 : Math.max(4, (v / top) * height);
            const before = other && earlier ? (earlier.values[i] ?? null) : null;
            return (
              <div
                key={keyAt(labels, i)}
                ref={(el) => {
                  bars.current[i] = el;
                }}
                role="listitem"
                tabIndex={i === Math.min(focusIndex, labels.length - 1) ? 0 : -1}
                aria-label={`${dayName(i)}: ${v === null ? text.notYet : format(v)}${isPeak ? `, ${text.peak}` : ""}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => {
                  setFocusIndex(i);
                  setActive(i);
                }}
                onBlur={() => setActive(null)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`group relative flex flex-col items-center gap-2 rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal`}
              >
                <div className="relative flex w-full items-end justify-center" style={{ height: height + 16 }}>
                  <motion.div
                    className="relative w-full max-w-[28px] rounded-mini"
                    initial={false}
                    animate={{
                      height: grown ? h : 4,
                      opacity: dim ? 0.4 : 1,
                      backgroundColor: v === null ? "var(--kiln-rail)" : isPeak ? "var(--kiln-viz-1)" : "var(--kiln-rail-strong)",
                    }}
                    transition={reduce ? { duration: 0 } : { height: { ...spring, delay: inView ? i * 0.04 : 0 }, opacity: { duration: 0.15 }, backgroundColor: { duration: 0.25 } }}
                  />
                  {/* The earlier period's outline sits over the bar, so a lower value still shows as a dashed cap inside
                      it, and days still to come show what they have to beat. */}
                  {before !== null && (
                    <motion.div
                      aria-hidden
                      className={`absolute bottom-0 w-full max-w-[28px] rounded-mini border border-dashed ${
                        // On the coloured peak bar a surface-coloured dash keeps the cap readable.
                        isPeak && v !== null && before <= v ? "border-[color-mix(in_srgb,var(--kiln-panel)_80%,transparent)]" : "border-[color-mix(in_srgb,var(--kiln-ink)_40%,transparent)]"
                      }`}
                      initial={false}
                      animate={{ height: grown ? Math.max(4, (before / top) * height) : 4, opacity: dim ? 0.4 : 1 }}
                      transition={reduce ? { duration: 0 } : { height: { ...spring, delay: inView ? i * 0.04 : 0 }, opacity: { duration: 0.15 } }}
                    />
                  )}
                  <AnimatePresence>
                    {active === i && v !== null && (
                      <motion.div
                        aria-hidden
                        initial={{ opacity: 0, y: reduce ? 0 : 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        className="pointer-events-none absolute z-10 w-max rounded-control-xs bg-contrast px-2.5 py-1.5 text-center shadow-floating"
                        style={{ bottom: Math.max(h, before === null ? 0 : (before / top) * height) + 8 }}
                      >
                        <p className="text-caption leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{dayName(i)}</p>
                        <p className="text-label font-medium leading-5 tabular-nums text-on-contrast">{format(v)}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <span aria-hidden className={`max-w-full truncate text-caption leading-4 transition-colors ${active === i ? "text-ink" : "text-ink-muted"}`}>
                  {name}
                </span>
              </div>
            );
          })}
        </div>
        {compare && (
          // Names the outline bars; kept in place (invisible) on the last period so switching never moves the card.
          <div aria-hidden className={`mt-4 flex items-center gap-4 text-caption leading-4 text-ink-muted ${earlier ? "" : "invisible"}`}>
            <span className="flex items-center gap-1.5">
              {/* Grey days with the blue biggest day, so the swatch matches every solid bar. */}
              <span className="flex h-3 w-[9px] overflow-hidden rounded-micro">
                <span className="w-1/2 bg-rail-strong" />
                <span className="w-1/2 bg-viz-1" />
              </span>
              {period.label}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-2 rounded-micro border border-dashed border-[color-mix(in_srgb,var(--kiln-ink)_40%,transparent)]" />
              {earlier?.label ?? text.earlier}
            </span>
          </div>
        )}
      </div>

      {stats && (
        <div className="flex min-w-[min(200px,100%)] flex-[1_1_200px] flex-col gap-4">
          <div className={`${card} flex flex-1 flex-col`}>
            <p className="flex items-center gap-2 text-label leading-5 text-ink-muted">
              <span aria-hidden className="size-2 rounded-full bg-viz-1" />
              {text.biggest}
            </p>
            <div className="mt-3">
              <p className="text-heading font-medium leading-8 tracking-[-0.02em] text-ink tabular-nums">
                {peak >= 0 ? <Rolling value={values[peak] ?? 0} format={format} reduce={reduce} /> : "—"}
              </p>
              <div className="relative h-5 overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p key={`${period.id}-peak`} {...swap} transition={spring} className="text-label leading-5 text-ink-muted">
                    {peak >= 0 ? dayName(peak) : text.noDays}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
            {other && otherPeak !== null && <TileFoot label={other.label} value={format(otherPeak)} />}
          </div>
          <div className={`${card} flex flex-1 flex-col`}>
            <p className="text-label leading-5 text-ink-muted">{text.average}</p>
            <div className="mt-3">
              <p className="text-heading font-medium leading-8 tracking-[-0.02em] text-ink tabular-nums">
                <Rolling value={average} format={format} reduce={reduce} />
              </p>
              <div className="relative h-5 overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p key={`${period.id}-avg`} {...swap} transition={spring} className="text-label leading-5 text-ink-muted">
                    {fillLabel(complete ? text.over : text.overSoFar, { count: known.length })}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
            {other && otherAverage !== null && <TileFoot label={other.label} value={format(otherAverage)} />}
          </div>
        </div>
      )}
    </div>
  );
}
