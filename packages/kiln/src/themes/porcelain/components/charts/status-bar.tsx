/*!
 * Kiln · Porcelain · Status bar
 * Ported from beUI (https://github.com/starc007/ui-components), components/charts/status-bar/plot.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/status-bar/context.ts, legend.tsx and
 * tooltip.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: Kiln's status tones (positive, caution, critical, accent, neutral) instead of hard-coded colours;
 * Kiln's API (data, statuses, active / defaultActive / onActiveChange by index, title, legend) in one component instead
 * of the context parts; an unknown status draws as neutral instead of throwing; the history as a slider with a visible
 * focus ring and every period's reading as its value, in place of a hidden range input; a positioned tooltip instead of
 * the @floating-ui/dom one; a role="img" summary and a hidden table; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useFlowWidth, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";

/** The colour a status takes: Kiln's status tones, the accent, or a neutral grey for no data. */
export type StatusBarTone = "positive" | "caution" | "critical" | "accent" | "neutral";

export interface StatusBarStatus {
  /** The key a period's `status` points to, e.g. "degraded". */
  id: string;
  /** Its name in the legend, the tooltip and the table, e.g. "Degraded performance". */
  label: string;
  /** Its colour (default "neutral"). */
  tone?: StatusBarTone;
  /** Any CSS color in place of the tone, e.g. "var(--kiln-viz-4)". */
  color?: string;
}

export interface StatusBarDatum {
  /** The period as people read it, e.g. "Dec 3" or "14:00–15:00". */
  label: string;
  /** The `id` of its status, e.g. "operational". An id not in `statuses` draws as neutral. */
  status: string;
  /** An extra line under the status, e.g. "Elevated error rates in eu-west for 18 minutes". */
  description?: string;
}

/** Every word Status bar writes or reads out. `{name}`, `{from}` and the rest are filled in. */
export const statusBarLabels = {
  /** The bar's name when it has no `title` or `label`. */
  chart: "Status history",
  /** Shown in place of the bar when there is no data. */
  empty: "No status data yet",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}:",
  /** Ends the summary. */
  latest: "Latest: {status}.",
  /** Names the bar, which screen readers announce as a slider. */
  points: "{name}, period by period",
  /** Read once the bar has focus. */
  hint: "Use the arrow keys to read each period.",
  /** Heads the data table's columns. */
  period: "Period",
  status: "Status",
  details: "Details",
  /** Names the legend of statuses. */
  statuses: "{name}: statuses",
};

export type StatusBarLabels = typeof statusBarLabels;

export interface StatusBarProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One entry per period, oldest first. The bar never fills in or merges periods. */
  data: StatusBarDatum[];
  /** The statuses periods can have (default operational, degraded, outage, maintenance and no data). */
  statuses?: StatusBarStatus[];
  /** The inspected period, by index (controlled). */
  active?: number | null;
  /** The inspected period at first, by index (uncontrolled). */
  defaultActive?: number | null;
  /** Called with the period under the pointer or the arrow keys, or null when it leaves. */
  onActiveChange?: (index: number | null) => void;
  /** The legend of statuses under the bar (default true). */
  legend?: boolean;
  /** How many periods have each status, after its name in the legend (default false). */
  counts?: boolean;
  /** The first and last period's labels under the bar (default true). */
  endLabels?: boolean;
  /** The bar's height in px (default 32). */
  height?: number;
  /** Names the bar for screen readers, e.g. "API status, last 90 days". Defaults to the title. */
  label?: string;
  /** Heading above the bar, e.g. "API". */
  title?: string;
  /** Line under the title, e.g. "99.92% uptime · Last 90 days". */
  description?: string;
  /** Replaces any of the words the bar writes, e.g. `{ empty: "No gauge readings yet" }`. The statuses' own names come from `statuses`. */
  labels?: Partial<StatusBarLabels>;
  /** Locale for the counts, e.g. "ar-EG" (default "en-US"). The bar keeps time running left to right on a right-to-left page. */
  locale?: string;
}

/** The statuses a status bar uses unless you pass your own. */
export const STATUS_BAR_STATUSES: StatusBarStatus[] = [
  { id: "operational", label: "Operational", tone: "positive" },
  { id: "degraded", label: "Degraded", tone: "caution" },
  { id: "outage", label: "Outage", tone: "critical" },
  { id: "maintenance", label: "Maintenance", tone: "accent" },
  { id: "unknown", label: "No data", tone: "neutral" },
];

const TONES: Record<StatusBarTone, string> = {
  positive: "var(--kiln-positive)",
  caution: "var(--kiln-caution)",
  critical: "var(--kiln-critical)",
  accent: "var(--kiln-signal)",
  // Mixed from ink rather than a rail, so "no data" still shows as a bar in Dark.
  neutral: "color-mix(in srgb, var(--kiln-ink) 36%, var(--kiln-panel))",
};
const ENTRANCE = 0.18;
const muted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A row of slim bars, one per period, coloured by status: an uptime history for a status page or a service card. */
export function StatusBar({
  data,
  statuses = STATUS_BAR_STATUSES,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  legend = true,
  counts = false,
  endLabels = true,
  height = 32,
  label,
  title,
  description,
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: StatusBarProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [boxRef, width] = useFlowWidth(480);
  const text = { ...statusBarLabels, ...labels };
  const num = (v: number) => v.toLocaleString(locale);
  const name = label ?? title ?? text.chart;
  const n = data.length;
  const last = n - 1;
  const empty = n === 0;

  const byId = useMemo(() => new Map(statuses.map((s) => [s.id, s])), [statuses]);
  const rows = data.map((d) => ({ d, status: byId.get(d.status) ?? { id: d.status, label: d.status, tone: "neutral" as const } }));
  const colorOf = (s: StatusBarStatus) => s.color ?? TONES[s.tone ?? "neutral"];

  const [raw, setActive] = useControllableState<number | null>(activeProp, defaultActive, onActiveChange);
  useClearOnTapAway(boxRef, raw !== null, () => setActive(null));
  const active = raw !== null && raw >= 0 && raw < n ? raw : null;

  const reading = (i: number) => [rows[i].d.label, rows[i].status.label, rows[i].d.description].filter(Boolean).join(". ");
  const tally = statuses.map((s) => ({ s, count: rows.filter((r) => r.status.id === s.id).length }));
  const summary = empty
    ? `${name}. ${text.empty}.`
    : `${fillLabel(text.range, { name, from: rows[0].d.label, to: rows[last].d.label })} ${tally
        .filter((t) => t.count)
        .map((t) => `${t.s.label} ${num(t.count)}`)
        .join(", ")}. ${fillLabel(text.latest, { status: rows[last].status.label })}`;

  const indexAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(Math.floor(((e.clientX - r.left) / Math.max(r.width, 1)) * n), 0, last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? last;
    const page = Math.max(1, Math.round(n / 10));
    const to =
      e.key === "ArrowRight" || e.key === "ArrowUp" ? (active === null ? last : from + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? from - 1
      : e.key === "PageUp" ? from + page
      : e.key === "PageDown" ? from - page
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (to !== null) {
      e.preventDefault();
      setActive(clamp(to, 0, last));
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  // The tooltip above the bar in focus, kept inside the chart's width.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tipW, setTipW] = useState(180);
  useLayoutEffect(() => {
    const w = tipRef.current?.offsetWidth;
    if (w && w !== tipW) setTipW(w);
  }, [active, tipW]);
  const tipLeft = active === null ? 0 : clamp(((active + 0.5) / n) * width - tipW / 2, 0, Math.max(0, width - tipW));
  const gap = n > 60 || width / Math.max(n, 1) < 6 ? 1 : n > 30 ? 2 : 4;

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-3 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div ref={boxRef} className="relative min-w-0 [contain:inline-size]">
        {empty ? (
          <p role="img" aria-label={summary} className="py-2 text-label leading-5 text-ink-muted">
            <span aria-hidden>{text.empty}</span>
          </p>
        ) : (
          <>
            <div role="img" aria-label={summary} dir="ltr" className="flex items-stretch" style={{ height, gap }}>
              {rows.map((r, i) => (
                <motion.span
                  key={i}
                  data-status={r.status.id}
                  className="block min-w-0 flex-1"
                  style={{ originY: 1 }}
                  initial={reduce ? false : { opacity: 0, y: 4, scaleY: 0.9 }}
                  whileInView={{ opacity: 1, y: 0, scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          opacity: { duration: 0.24, ease: easings.out, delay: (i / Math.max(last, 1)) * ENTRANCE },
                          y: { ...springs.snap, delay: (i / Math.max(last, 1)) * ENTRANCE },
                          scaleY: { ...springs.snap, delay: (i / Math.max(last, 1)) * ENTRANCE },
                        }
                  }
                >
                  {/* The colour and the dimming sit on an inner layer, so a status change crossfades on its own. */}
                  <span
                    className="block size-full rounded-mini transition-[background-color,opacity] duration-150 motion-reduce:transition-none"
                    style={{ background: colorOf(r.status), opacity: active !== null && active !== i ? 0.45 : 1 }}
                  />
                </motion.span>
              ))}
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.points, { name })}
              aria-orientation="horizontal"
              aria-valuemin={1}
              aria-valuemax={n}
              aria-valuenow={(active ?? last) + 1}
              aria-valuetext={reading(active ?? last)}
              aria-describedby={`${uid}-hint`}
              onPointerDown={(e) => setActive(indexAt(e))}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" || e.buttons) setActive(indexAt(e));
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "mouse") return;
                if (e.currentTarget !== document.activeElement || !e.currentTarget.matches(":focus-visible")) setActive(null);
              }}
              onKeyDown={onKeyDown}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible") && active === null) setActive(last);
              }}
              onBlur={() => setActive(null)}
              className="absolute -inset-x-1 -top-1 cursor-crosshair touch-pan-y rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              style={{ height: height + 8 }}
            />
            <span id={`${uid}-hint`} className="sr-only">
              {text.hint}
            </span>
            {endLabels && (
              <div aria-hidden dir="ltr" className="mt-1.5 flex justify-between gap-4 text-caption leading-4 text-ink-muted">
                <span className="truncate">{rows[0].d.label}</span>
                {last > 0 && <span className="truncate">{rows[last].d.label}</span>}
              </div>
            )}
            <AnimatePresence>
              {active !== null && (
                <motion.div
                  key="tip"
                  ref={tipRef}
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.12 }}
                  style={{ left: tipLeft, bottom: "calc(100% + 8px)" }}
                  className="pointer-events-none absolute z-10 w-max min-w-[140px] max-w-[260px] rounded-control-sm bg-contrast px-3 py-2 shadow-floating"
                >
                  <p className={`text-caption leading-4 ${muted}`}>{rows[active].d.label}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-label font-medium leading-5 text-on-contrast">
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: colorOf(rows[active].status) }} />
                    {rows[active].status.label}
                  </p>
                  {rows[active].d.description && <p className={`mt-0.5 text-caption leading-4 ${muted}`}>{rows[active].d.description}</p>}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {legend && !empty && (
        <ul aria-label={fillLabel(text.statuses, { name })} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption leading-4 text-ink-muted">
          {tally.map(({ s, count }) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <span aria-hidden className="h-3 w-1.5 rounded-full" style={{ background: colorOf(s) }} />
              <span>{s.label}</span>
              {counts && <span className="tabular-nums">({num(count)})</span>}
            </li>
          ))}
        </ul>
      )}

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.period}</th>
                <th scope="col">{text.status}</th>
                <th scope="col">{text.details}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.d.label}</th>
                  <td>{r.status.label}</td>
                  <td>{r.d.description ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
