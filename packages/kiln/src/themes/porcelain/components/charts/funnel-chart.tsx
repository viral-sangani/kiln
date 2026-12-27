/*!
 * Kiln · Porcelain · Funnel chart
 * Ported from beUI (https://github.com/starc007/ui-components), components/charts/funnel-chart.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/funnel-chart/model.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the hard-coded blues; Kiln's API (stages, orientation, format,
 * locale, title, label); one component instead of the context parts; stage labels, counts and the stage-to-stage rates
 * drawn beside and between the stages instead of only in tooltips; a simple positioned tooltip in place of the
 * @floating-ui/dom one; stages you reach with the arrow keys, with a focus ring and their figures as their names; a
 * role="img" summary and a hidden table; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type RefObject } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";

export interface FunnelChartStage {
  /** Stage name beside its band, in the tooltip and the table, e.g. "Started checkout". */
  label: string;
  /** The count that reached this stage, e.g. 1840. Negative and non-finite counts are left out. */
  value: number;
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to the accent, lighter at each stage. */
  color?: string;
}

/** Every word Funnel chart writes or reads out. `{percent}`, `{count}` and the rest are filled in. */
export const funnelChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Funnel chart",
  /** Shown in place of the chart when there are no stages. */
  empty: "No data yet",
  /** A stage's share of the first stage. */
  ofStart: "{percent} of the start",
  /** A stage's share of the stage before it. */
  ofPrevious: "{percent} of the stage before",
  /** How many more reached a stage than the one before. */
  gained: "{count} gained",
  /** How many fewer reached a stage than the one before. */
  dropped: "{count} dropped",
  /** Beside the last stage's share of the first, under the funnel and in the summary. */
  overall: "Overall conversion",
  /** Names the list of stages. */
  stages: "{name}: stages",
  /** Heads the data table's columns. */
  stage: "Stage",
  ofStartColumn: "Of the start",
  ofPreviousColumn: "Of the stage before",
};

export type FunnelChartLabels = typeof funnelChartLabels;

export interface FunnelChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The stages in order, from the widest (everyone who started) to the narrowest. */
  stages: FunnelChartStage[];
  /** "vertical" narrows from top to bottom with labels beside each band; "horizontal" narrows from left to right. */
  orientation?: "vertical" | "horizontal";
  /** Formats the counts, e.g. (v) => v.toLocaleString("en-US"). */
  format?: (value: number) => string;
  /** The noun after a count in the tooltip, table and spoken labels, e.g. "visitors" (default "people"). */
  unit?: string;
  /** The line under the funnel with the first and last counts and the overall conversion (default true). */
  summary?: boolean;
  /** Height in px of a stage's row (vertical, default 56) or of the funnel band (horizontal, default 128). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Checkout funnel, November". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Checkout funnel". */
  title?: string;
  /** Line under the title, e.g. "Last 30 days · All channels". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). On a right-to-left page the text follows the page; a horizontal funnel still narrows left to right. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ overall: "Reached the coast" }`. */
  labels?: Partial<FunnelChartLabels>;
}

type Stage = FunnelChartStage & { key: string; share: number; ofStart: number | null; ofPrevious: number | null; change: number | null };

const MIN_COLUMN = 96;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

const keyAt = chartKey;

/** Keeps the stage order and leaves out counts that are negative or not numbers. */
function buildFunnel(stages: FunnelChartStage[]) {
  const valid = stages.filter((s) => Number.isFinite(s.value) && s.value >= 0);
  const labels = valid.map((s) => s.label);
  const first = valid[0]?.value ?? 0;
  const last = valid[valid.length - 1]?.value ?? 0;
  const max = valid.reduce((m, s) => Math.max(m, s.value), 0);
  const rows: Stage[] = valid.map((s, i) => {
    const previous = valid[i - 1]?.value;
    return {
      ...s,
      key: keyAt(labels, i),
      share: max > 0 ? s.value / max : 0,
      ofStart: first > 0 ? (s.value / first) * 100 : null,
      ofPrevious: previous !== undefined && previous > 0 ? (s.value / previous) * 100 : null,
      change: previous === undefined ? null : s.value - previous,
    };
  });
  return { rows, first, last, overall: first > 0 ? (last / first) * 100 : null };
}

/** One stage's band: its middle width is its count; shared boundaries meet the next band exactly, on smooth curves. */
function funnelPath(shares: number[], i: number, horizontal: boolean, cross: number, along: number) {
  const n = shares.length;
  const v = Math.max(shares[i], 0.02);
  const a = i === 0 ? v : (Math.max(shares[i - 1], 0.02) + v) / 2;
  const b = i === n - 1 ? v : (v + Math.max(shares[i + 1], 0.02)) / 2;
  const start = (i / n) * along;
  const end = ((i + 1) / n) * along;
  const mid = (start + end) / 2;
  const q = (end - start) / 4;
  const p = (c: number, l: number) => (horizontal ? `${r1(l)},${r1(c)}` : `${r1(c)},${r1(l)}`);
  const lo = (w: number) => cross * (0.5 - w / 2);
  const hi = (w: number) => cross * (0.5 + w / 2);
  return `M${p(lo(a), start)}L${p(hi(a), start)}C${p(hi(a), start + q)} ${p(hi(v), mid - q)} ${p(hi(v), mid)}C${p(hi(v), mid + q)} ${p(hi(b), end - q)} ${p(hi(b), end)}L${p(lo(b), end)}C${p(lo(b), end - q)} ${p(lo(v), mid + q)} ${p(lo(v), mid)}C${p(lo(v), mid - q)} ${p(lo(a), start + q)} ${p(lo(a), start)}Z`;
}

function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Conversion stages with their counts, the rate from each stage to the next, and the overall rate. */
export function FunnelChart({
  stages,
  orientation = "vertical",
  format,
  unit = "people",
  summary = true,
  height,
  label,
  title,
  description,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: FunnelChartProps) {
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v)), [format, locale]);
  const percent = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, minimumFractionDigits: 1 });
    return (v: number | null) => (v === null ? "–" : f.format(v / 100));
  }, [locale]);
  const text = { ...funnelChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const { rows, first, last, overall } = useMemo(() => buildFunnel(stages), [stages]);
  const n = rows.length;
  const empty = n === 0;
  const horizontal = orientation === "horizontal";
  const colorOf = (i: number) => rows[i].color ?? `color-mix(in oklab, var(--kiln-viz-1) ${Math.round(n > 1 ? 100 - (i / (n - 1)) * 52 : 100)}%, var(--kiln-panel))`;
  const shares = rows.map((s) => s.share);
  const grown = inView || reduce;

  const [activeAt, setActive] = useState<number | null>(null);
  useClearOnTapAway(boxRef, activeAt !== null, () => setActive(null));
  const active = activeAt !== null && activeAt < n ? activeAt : null;
  const [focusAt, setFocusAt] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const move = (to: number) => {
    const next = clamp(to, 0, n - 1);
    setFocusAt(next);
    items.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLLIElement>, i: number) => {
    const to =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      move(to);
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  const readout = (s: Stage, i: number) =>
    `${s.label}: ${fmt(s.value)} ${unit}, ${fillLabel(text.ofStart, { percent: percent(s.ofStart) })}${
      i > 0
        ? `, ${fillLabel(text.ofPrevious, { percent: percent(s.ofPrevious) })}, ${fillLabel((s.change ?? 0) > 0 ? text.gained : text.dropped, { count: fmt(Math.abs(s.change ?? 0)) })}`
        : ""
    }`;
  const summaryText = empty
    ? `${name}. ${text.empty}.`
    : `${name}: ${rows.map((s) => `${s.label} ${fmt(s.value)}`).join(", ")}. ${text.overall} ${percent(overall)}.`;

  // Geometry. Vertical: a label column, the funnel, a count column; rows of `height`. Horizontal: columns of at least
  // 96 px that scroll sideways when there are too many for the width.
  const rowH = height ?? (horizontal ? 128 : 56);
  const narrow = width < 420;
  const labelW = horizontal ? 0 : clamp(Math.round(width * (narrow ? 0.34 : 0.3)), narrow ? 96 : 120, 200);
  // The count column grows for long figures (about 8 px a digit at this size), up to two fifths of the width.
  const widest = rows.reduce((w, s) => Math.max(w, fmt(s.value).length), 0);
  const valueW = horizontal ? 0 : clamp(widest * 8 + 12, narrow ? 76 : 96, Math.max(narrow ? 76 : 96, Math.round(width * 0.4)));
  const crossSize = horizontal ? rowH : Math.max(width - labelW - valueW - 24, 40);
  const alongSize = horizontal ? Math.max(width, n * MIN_COLUMN) : n * rowH;
  const band = alongSize / Math.max(n, 1);
  const collapsed = shares.map(() => 0);

  // Tooltip beside the stage in focus, measured after each render so it stays inside the chart.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 196, h: 96 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if ((w && w !== tip.w) || (h && h !== tip.h)) setTip({ w: w || tip.w, h: h || tip.h });
  }, [active, tip]);
  let tipLeft = 0;
  let tipTop = 0;
  if (active !== null) {
    if (horizontal) {
      const cx = (active + 0.5) * band;
      tipLeft = clamp(cx - tip.w / 2, 0, Math.max(0, alongSize - tip.w));
      tipTop = 44 + rowH / 2 - tip.h - Math.max(shares[active], 0.02) * (rowH / 2) - 8;
      if (tipTop < 0) tipTop = 44 + rowH / 2 + Math.max(shares[active], 0.02) * (rowH / 2) + 8;
    } else {
      const cx = labelW + 12 + crossSize / 2 + (Math.max(shares[active], 0.02) * crossSize) / 2 + 12;
      tipLeft = cx + tip.w <= width ? cx : clamp(labelW + 12 + crossSize / 2 - tip.w / 2, 0, Math.max(0, width - tip.w));
      tipTop = clamp(active * rowH + rowH / 2 - tip.h / 2, 0, Math.max(0, n * rowH - tip.h));
    }
  }

  const shape = (
    <svg
      role="img"
      aria-label={summaryText}
      width={horizontal ? alongSize : crossSize}
      height={horizontal ? rowH : alongSize}
      className="block overflow-visible"
    >
      {rows.map((s, i) => (
        <motion.path
          key={s.key}
          fill={colorOf(i)}
          initial={false}
          animate={{ d: funnelPath(grown ? shares : collapsed, i, horizontal, crossSize, alongSize), opacity: active !== null && active !== i ? 0.45 : 1 }}
          transition={reduce ? { duration: 0 } : { d: { duration: 0.6, ease: easings.out, delay: inView ? i * 0.04 : 0 }, opacity: { duration: durations.fast } }}
        />
      ))}
      {/* Hairlines between the stages, so neighbours with close tints stay apart. */}
      {rows.slice(1).map((s, i) => {
        const at = (i + 1) * band;
        return horizontal ? (
          <line key={s.key} x1={r1(at)} x2={r1(at)} y1={0} y2={rowH} stroke="var(--kiln-panel)" strokeWidth={1.5} />
        ) : (
          <line key={s.key} x1={0} x2={crossSize} y1={r1(at)} y2={r1(at)} stroke="var(--kiln-panel)" strokeWidth={1.5} />
        );
      })}
    </svg>
  );

  // The rate from one stage to the next, on the boundary between them.
  const chips = rows.slice(1).map((s, i) => (
    <span
      key={s.key}
      aria-hidden
      className="pointer-events-none absolute z-[1] inline-flex h-5 items-center whitespace-nowrap rounded-full bg-panel px-1.5 text-caption font-medium leading-4 tabular-nums text-ink-muted shadow-hairline"
      style={horizontal ? { left: (i + 1) * band, top: 44 + rowH / 2, translate: "-50% -50%" } : { left: labelW + 12 + crossSize / 2, top: (i + 1) * rowH, translate: "-50% -50%" }}
    >
      {percent(s.ofPrevious)}
    </span>
  ));

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div ref={boxRef} className="min-w-0 [contain:inline-size]">
        {empty ? (
          <p className="grid min-h-40 place-items-center text-label text-ink-muted">{text.empty}</p>
        ) : horizontal ? (
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div dir="ltr" className="relative" style={{ width: alongSize }} onPointerLeave={(e) => e.pointerType === "mouse" && !keyboard && setActive(null)}>
              <div className="pointer-events-none absolute left-0" style={{ top: 44 }}>
                {shape}
              </div>
              {chips}
              <ol aria-label={fillLabel(text.stages, { name })} className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                {rows.map((s, i) => (
                  <li
                    key={s.key}
                    ref={(el) => {
                      items.current[i] = el;
                    }}
                    tabIndex={i === Math.min(focusAt, n - 1) ? 0 : -1}
                    aria-label={readout(s, i)}
                    onPointerEnter={() => {
                      setKeyboard(false);
                      setActive(i);
                    }}
                    onFocus={(e) => {
                      setFocusAt(i);
                      setActive(i);
                      setKeyboard(e.currentTarget.matches(":focus-visible"));
                    }}
                    onBlur={() => {
                      setKeyboard(false);
                      setActive(null);
                    }}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    className={`flex min-w-0 flex-col items-center justify-between rounded-control-xs px-1.5 text-center ${ring}`}
                    style={{ height: 44 + rowH + 28 }}
                  >
                    <span aria-hidden className="flex w-full min-w-0 flex-col items-center pt-0.5">
                      <span className="w-full truncate text-caption leading-4 text-ink-muted">{s.label}</span>
                      <span className="text-body font-medium leading-5 tabular-nums text-ink">{fmt(s.value)}</span>
                    </span>
                    <span aria-hidden className="pb-1 text-caption leading-4 tabular-nums text-ink-muted">
                      {percent(s.ofStart)}
                    </span>
                  </li>
                ))}
              </ol>
              <FunnelTip tipRef={tipRef} stage={active === null ? null : rows[active]} index={active} left={tipLeft} top={tipTop} reduce={reduce} fmt={fmt} percent={percent} unit={unit} text={text} />
            </div>
          </div>
        ) : (
          <div className="relative" style={{ height: n * rowH }} onPointerLeave={(e) => e.pointerType === "mouse" && !keyboard && setActive(null)}>
            <div className="pointer-events-none absolute top-0" style={{ left: labelW + 12 }}>
              {shape}
            </div>
            {chips}
            <ol aria-label={fillLabel(text.stages, { name })} className="relative flex flex-col">
              {rows.map((s, i) => (
                <li
                  key={s.key}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  tabIndex={i === Math.min(focusAt, n - 1) ? 0 : -1}
                  aria-label={readout(s, i)}
                  onPointerEnter={() => {
                    setKeyboard(false);
                    setActive(i);
                  }}
                  onFocus={(e) => {
                    setFocusAt(i);
                    setActive(i);
                    setKeyboard(e.currentTarget.matches(":focus-visible"));
                  }}
                  onBlur={() => {
                    setKeyboard(false);
                    setActive(null);
                  }}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={`grid min-w-0 items-center rounded-control-xs ${ring}`}
                  style={{ height: rowH, gridTemplateColumns: `${labelW}px minmax(0, 1fr) ${valueW}px` }}
                >
                  <span aria-hidden className={`min-w-0 ps-1 text-label leading-5 transition-colors ${rowH >= 48 ? "line-clamp-2" : "truncate"} ${active === i ? "text-ink" : "text-ink-muted"}`}>
                    {s.label}
                  </span>
                  <span aria-hidden />
                  <span aria-hidden className="flex flex-col items-end pe-1">
                    <span className="text-body font-medium leading-5 tabular-nums text-ink">{fmt(s.value)}</span>
                    <span className="text-caption leading-4 tabular-nums text-ink-muted">{percent(s.ofStart)}</span>
                  </span>
                </li>
              ))}
            </ol>
            <FunnelTip tipRef={tipRef} stage={active === null ? null : rows[active]} index={active} left={tipLeft} top={tipTop} reduce={reduce} fmt={fmt} percent={percent} unit={unit} text={text} />
          </div>
        )}
      </div>

      {summary && !empty && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-3 text-label leading-5">
          <span className="text-ink-muted tabular-nums">
            {fmt(first)} → {fmt(last)} {unit}
          </span>
          <span className="flex items-center gap-2">
            <span className="text-ink-muted">{text.overall}</span>
            <span className="font-medium tabular-nums text-ink">{percent(overall)}</span>
          </span>
        </div>
      )}

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.stage}</th>
                <th scope="col">{unit.charAt(0).toUpperCase() + unit.slice(1)}</th>
                <th scope="col">{text.ofStartColumn}</th>
                <th scope="col">{text.ofPreviousColumn}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s, i) => (
                <tr key={s.key}>
                  <th scope="row">{s.label}</th>
                  <td>{fmt(s.value)}</td>
                  <td>{percent(s.ofStart)}</td>
                  <td>{i === 0 ? "–" : percent(s.ofPrevious)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FunnelTip({
  tipRef,
  stage,
  index,
  left,
  top,
  reduce,
  fmt,
  percent,
  unit,
  text,
}: {
  tipRef: RefObject<HTMLDivElement | null>;
  stage: Stage | null;
  index: number | null;
  left: number;
  top: number;
  reduce: boolean;
  fmt: (v: number) => string;
  percent: (v: number | null) => string;
  unit: string;
  text: FunnelChartLabels;
}) {
  return (
    <AnimatePresence>
      {stage && index !== null && (
        <motion.div
          key="tip"
          ref={tipRef}
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.12 }}
          style={{ left, top }}
          className="pointer-events-none absolute z-10 w-max min-w-[168px] rounded-control-sm bg-contrast p-3 shadow-floating"
        >
          <p className={`text-caption font-medium leading-4 ${tipMuted}`}>{stage.label}</p>
          <p className="mt-1 text-body font-medium leading-5 tabular-nums text-on-contrast">
            {fmt(stage.value)} {unit}
          </p>
          <div className="mt-1.5 flex flex-col gap-0.5 text-caption leading-4 tabular-nums">
            {index > 0 && (
              <>
                <span className="text-on-contrast">{fillLabel(text.ofPrevious, { percent: percent(stage.ofPrevious) })}</span>
                <span className={tipMuted}>
                  {fillLabel((stage.change ?? 0) > 0 ? text.gained : text.dropped, { count: fmt(Math.abs(stage.change ?? 0)) })}
                </span>
              </>
            )}
            <span className={tipMuted}>{fillLabel(text.ofStart, { percent: percent(stage.ofStart) })}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
