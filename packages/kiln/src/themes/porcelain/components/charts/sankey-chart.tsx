/*!
 * Kiln · Porcelain · Sankey chart
 * Ported from beUI (https://github.com/starc007/ui-components), components/charts/sankey-chart/plot.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/sankey-chart/context.tsx, tooltip.tsx
 * and model.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the hard-coded palette; Kiln's chart API (nodes and links, format,
 * locale, title, active / defaultActive / onActiveChange by node or link id) in one component instead of the context
 * parts; the layout lives in core/charts-flow.ts; a positioned tooltip in place of the @floating-ui/dom one; nodes are a
 * list you walk with the arrow keys, with a focus ring and their figures as their names; label halos in the panel
 * colour; a role="img" summary and a hidden table; a tap elsewhere clears what a tap lit; the shared reduced-motion hook
 * and motion tokens. The i18n messages became plain sentence-case copy.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { sankeyClean, sankeyLayout, sankeyStep, useFlowWidth, type FlowPlacedLink, type FlowPlacedNode } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";

export interface SankeyChartNode {
  /** Unique key that links point to, e.g. "paid-search". Repeated ids keep the first node. */
  id: string;
  /** Name beside the node, in the tooltip and the table, e.g. "Paid search". */
  label: string;
  /** Any CSS color, e.g. "var(--kiln-viz-3)". Defaults to the chart colours, in node order. */
  color?: string;
  /** An extra line in the node's tooltip and spoken name, e.g. "Google and Bing ads". */
  description?: string;
}

export interface SankeyChartLink {
  /** Unique key, e.g. "search-trial". Defaults to `source:target`; unnamed links between the same pair add up. */
  id?: string;
  /** The `id` of the node the flow leaves, e.g. "paid-search". */
  source: string;
  /** The `id` of the node the flow enters, e.g. "trial". */
  target: string;
  /** How much flows, e.g. 1840. Zero, negative and non-finite values are left out. */
  value: number;
}

/** Every word Sankey chart writes or reads out. `{name}`, `{count}` and the rest are filled in. */
export const sankeyChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Sankey chart",
  /** Shown in place of the chart when there are no flows. */
  empty: "No flows to show",
  /** Opens the summary read by screen readers; the largest flows follow. */
  overview: "{name}: {flows} flows between {nodes} nodes in {columns} columns. Largest:",
  /** One flow, e.g. "Rain to Severn". */
  flow: "{from} to {to}",
  /** A node that both takes and gives, as screen readers hear it. */
  through: "in {in}, out {out}",
  /** Heads a node's incoming and outgoing flows. */
  from: "From",
  to: "To",
  /** Flows a node's tooltip leaves out. */
  more: "{count} more",
  /** A flow's share of its source. */
  share: "{percent} of {source}",
  /** Names the list of nodes. */
  nodes: "{name}: nodes",
  /** Heads the data table's columns. */
  flowColumn: "Flow",
  valueColumn: "Value",
  shareColumn: "Share of source",
};

export type SankeyChartLabels = typeof sankeyChartLabels;

export interface SankeyChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The nodes. Their columns come from the links: sources on the left, outcomes on the right. */
  nodes: SankeyChartNode[];
  /** Weighted flows between node ids. A link that would close a loop is left out. */
  links: SankeyChartLink[];
  /** Formats values in labels, the tooltip and the table, e.g. (v) => `$${v.toLocaleString("en-US")}`. */
  format?: (value: number) => string;
  /** The node or link lit up, by id (controlled). Link ids default to `source:target`. */
  active?: string | null;
  /** The node or link lit up at first, by id (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the node or link id under the pointer or in focus, or null when none is. */
  onActiveChange?: (id: string | null) => void;
  /** Plot height in px (default 320). The layout follows the measured width. */
  height?: number;
  /** Width of a node's bar in px (default 12). */
  nodeWidth?: number;
  /** Space between the nodes in a column in px (default 16). */
  nodePadding?: number;
  /** Each node's value under its label, where there is room (default true). */
  values?: boolean;
  /** Names the chart for screen readers, e.g. "Where November's sign-ups came from". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Sign-up flow". */
  title?: string;
  /** Line under the title, e.g. "November 2026 · All regions". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). Flows keep running left to right on a right-to-left page. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No water moved" }`. */
  labels?: Partial<SankeyChartLabels>;
}

type Active = { type: "node"; node: FlowPlacedNode } | { type: "link"; link: FlowPlacedLink } | null;

// Links draw in a column at a time; nodes fade up behind them.
const COLUMN_DELAY = 0.12;
const DRAW = 0.7;
// Nodes shorter than this keep their name in the tooltip and table only.
const MIN_LABEL = 12;
const LABEL_GAP = 8;
// Average glyph width of the 12 px label face, for fitting labels to a column.
const CHAR_W = 6.6;
// A node's pointer target reaches this far past its bar, and is at least this tall.
const HIT_SLOP = 4;
const MIN_HIT = 28;
// A thin flow still gets this much hover target.
const MIN_LINK_HIT = 8;
// Below this much room per column the plot keeps its width and scrolls sideways.
const MIN_COLUMN = 136;
const MAX_FLOWS = 3;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Fits a label to `room` px, ending in an ellipsis; null when nothing useful fits. */
function fit(text: string, room: number) {
  const chars = Math.floor(room / CHAR_W);
  if (chars >= text.length) return text;
  if (chars < 4) return null;
  return `${text.slice(0, chars - 1).trimEnd()}…`;
}

/** Weighted flows between nodes, laid out in columns from sources on the left to outcomes on the right. */
export function SankeyChart({
  nodes,
  links,
  format,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  height = 320,
  nodeWidth = 12,
  nodePadding = 16,
  values = true,
  label,
  title,
  description,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: SankeyChartProps) {
  const uid = useId().replace(/[^\w-]/g, "");
  const reduce = useReduceMotion();
  const [boxRef, width] = useFlowWidth(640);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const plotRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  // Keep the same initial values through hydration. Switching initial to false
  // when the preference resolves can leave the server's hidden frame in place.
  const shown = reduce || inView;
  const [entered, setEntered] = useState(false);
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v)), [format, locale]);
  const percent = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
    return (v: number) => f.format(v);
  }, [locale]);
  const text = { ...sankeyChartLabels, ...labels };
  const name = label ?? title ?? text.chart;

  const data = useMemo(() => sankeyClean(nodes, links), [nodes, links]);
  // Columns don't depend on the width, so the first layout says whether the plot needs to be wider than its box.
  const fitted = useMemo(() => sankeyLayout(data, { width, height, nodeWidth, nodePadding }), [data, width, height, nodeWidth, nodePadding]);
  const plotW = Math.max(width, fitted.columns * MIN_COLUMN);
  const layout = useMemo(
    () => (plotW === width ? fitted : sankeyLayout(data, { width: plotW, height, nodeWidth, nodePadding })),
    [fitted, data, plotW, width, height, nodeWidth, nodePadding],
  );
  const { columns, step } = layout;
  const empty = layout.nodes.length === 0;
  const colorOf = (node: FlowPlacedNode) => node.color ?? `var(--kiln-viz-${(node.index % 5) + 1})`;

  // A resize lays the chart out again at once; only a data change springs.
  const sizeKey = `${plotW}x${height}`;
  const [settledSize, setSettledSize] = useState(sizeKey);
  const resized = settledSize !== sizeKey;
  useLayoutEffect(() => {
    if (resized) setSettledSize(sizeKey);
  }, [resized, sizeKey]);

  // What is lit, controlled or not. An id left over from older data reads as nothing.
  const [rawActive, setActive] = useControllableState<string | null>(activeProp, defaultActive, onActiveChange);
  const activeNode = layout.nodes.find((n) => n.id === rawActive);
  const activeLink = activeNode ? undefined : layout.links.find((l) => l.id === rawActive);
  const active: Active = activeNode ? { type: "node", node: activeNode } : activeLink ? { type: "link", link: activeLink } : null;

  const neighbours = new Set<FlowPlacedNode>();
  if (active?.type === "node") {
    for (const l of layout.links) {
      if (l.source === active.node) neighbours.add(l.target);
      if (l.target === active.node) neighbours.add(l.source);
    }
  }
  const nodeLit = (n: FlowPlacedNode) => !active || (active.type === "node" ? active.node === n || neighbours.has(n) : active.link.source === n || active.link.target === n);
  const linkLit = (l: FlowPlacedLink) => !active || (active.type === "node" ? l.source === active.node || l.target === active.node : active.link === l);

  // The roving tab stop, kept as a node id; falls back to the first node.
  const [focusId, setFocusId] = useState<string | null>(null);
  const tabStop = layout.nodes.find((n) => n.id === focusId)?.id ?? layout.nodes[0]?.id;
  const [keyboard, setKeyboard] = useState(false);
  const items = useRef(new Map<string, HTMLLIElement>());
  const onKeyDown = (e: KeyboardEvent<HTMLLIElement>, node: FlowPlacedNode) => {
    if (e.key === "Escape") {
      if (rawActive !== null) {
        e.preventDefault();
        setActive(null);
      }
      return;
    }
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = sankeyStep(layout.nodes, columns, node, e.key);
    if (next && next !== node) items.current.get(next.id)?.focus();
    else setActive(node.id);
  };

  // A tap lights what it touched; touch has no hover to leave, so a tap anywhere else clears it.
  const touched = useRef(false);
  useEffect(() => {
    if (rawActive === null) return;
    const onDown = (e: globalThis.PointerEvent) => {
      if (touched.current && !plotRef.current?.contains(e.target as Node)) {
        touched.current = false;
        setActive(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [rawActive, setActive]);
  const point = (e: PointerEvent, id: string) => {
    if (e.pointerType === "touch") {
      if (e.type !== "pointerdown") return;
      touched.current = true;
    }
    setKeyboard(false);
    setActive(id);
  };

  const flowsOf = (node: FlowPlacedNode, dir: "in" | "out") =>
    layout.links.filter((l) => (dir === "in" ? l.target === node : l.source === node)).sort((a, b) => b.value - a.value);
  const nodeName = (n: FlowPlacedNode) =>
    [
      `${n.label}: ${fmt(n.value)}`,
      n.inValue && n.outValue ? fillLabel(text.through, { in: fmt(n.inValue), out: fmt(n.outValue) }) : null,
      ...(["in", "out"] as const).map((dir) => {
        const own = flowsOf(n, dir);
        return own.length ? `${dir === "in" ? text.from : text.to} ${own.map((l) => `${(dir === "in" ? l.source : l.target).label} ${fmt(l.value)}`).join(", ")}` : null;
      }),
      n.description ?? null,
    ]
      .filter(Boolean)
      .join("; ");
  const largest = [...data.links].sort((a, b) => b.value - a.value).slice(0, 3);
  const labelOf = new Map(data.nodes.map((n) => [n.id, n.label]));
  const summary = empty
    ? `${name}. ${text.empty}.`
    : `${fillLabel(text.overview, { name, flows: data.links.length.toLocaleString(locale), nodes: layout.nodes.length.toLocaleString(locale), columns: columns.toLocaleString(locale) })} ${largest
        .map((l) => `${fillLabel(text.flow, { from: labelOf.get(l.source) ?? "", to: labelOf.get(l.target) ?? "" })} ${fmt(l.value)}`)
        .join("; ")}.`;

  // The tooltip above the node or the flow's middle, flipped below when it would leave the top, kept inside the plot.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 200, h: 96 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (el && el.offsetWidth > 0 && (el.offsetWidth !== tip.w || el.offsetHeight !== tip.h)) setTip({ w: el.offsetWidth, h: el.offsetHeight });
  }, [rawActive, tip.w, tip.h]);
  let tipLeft = 0;
  let tipTop = 0;
  if (active) {
    const ax = active.type === "node" ? (active.node.x0 + active.node.x1) / 2 : (active.link.x0 + active.link.x1) / 2;
    const top = active.type === "node" ? active.node.y0 : (active.link.y0 + active.link.y1) / 2 - active.link.width / 2;
    const bottom = active.type === "node" ? active.node.y1 : (active.link.y0 + active.link.y1) / 2 + active.link.width / 2;
    tipLeft = clamp(ax - tip.w / 2, 0, Math.max(0, plotW - tip.w));
    tipTop = top - tip.h - 10 >= -8 ? top - tip.h - 10 : Math.min(bottom + 10, height - tip.h + 8);
  }

  const geometry = reduce || resized ? { duration: 0 } : springs.glide;
  // Labels sit right of their node, except the last column's, which sit left; so the last two columns share one gap.
  const fullRoom = step - nodeWidth - LABEL_GAP * 2;
  const sharedRoom = (step - nodeWidth - LABEL_GAP * 3) / 2;
  const labelRoom = (depth: number) => (columns < 2 ? plotW / 2 - nodeWidth : depth >= columns - 2 ? sharedRoom : fullRoom);
  const hitOrder = [...layout.links].sort((a, b) => b.width - a.width);
  const linkOpacity = (l: FlowPlacedLink) => (active ? (linkLit(l) ? 0.6 : 0.08) : 0.32);

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div ref={boxRef} className="min-w-0 [contain:inline-size]">
        {empty ? (
          <p role="img" aria-label={summary} className="grid place-items-center text-label text-ink-muted" style={{ height }}>
            <span aria-hidden>{text.empty}</span>
          </p>
        ) : (
          // Scrolls sideways when the columns would be too narrow. The padding, cancelled by the margin, keeps the
          // focus rings and node targets that reach past the plot from being clipped. While more is hidden at the end,
          // that edge fades, so a reader can tell there is more to scroll to.
          <div
            className={`-m-2 overflow-x-auto overflow-y-hidden p-2 ${plotW > width && !scrolledToEnd ? "[mask-image:linear-gradient(to_right,black_calc(100%-40px),transparent)]" : ""}`}
            onScroll={(e) => {
              const box = e.currentTarget;
              setScrolledToEnd(box.scrollLeft + box.clientWidth >= box.scrollWidth - 2);
            }}
          >
            <div
              ref={plotRef}
              className="relative"
              style={{ width: plotW, height }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "touch" && !keyboard) setActive(null);
              }}
            >
              <svg role="img" aria-label={summary} width={plotW} height={height} className="absolute inset-0 block overflow-visible [direction:ltr]">
                <defs>
                  {layout.links.map((l, i) => (
                    <linearGradient key={l.id} id={`${uid}-g${i}`} gradientUnits="userSpaceOnUse" x1={l.x0} x2={l.x1} y1={0} y2={0}>
                      <stop offset="0%" stopColor={colorOf(l.source)} />
                      <stop offset="100%" stopColor={colorOf(l.target)} />
                    </linearGradient>
                  ))}
                </defs>
                <g fill="none" pointerEvents="none">
                  {layout.links.map((l, i) => (
                    <motion.path
                      key={l.id}
                      stroke={`url(#${uid}-g${i})`}
                      strokeWidth={Math.max(1, l.width)}
                      initial={{ d: l.path, pathLength: 0, opacity: 0.32 }}
                      animate={shown ? { d: l.path, pathLength: 1, opacity: linkOpacity(l) } : undefined}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : {
                              d: geometry,
                              pathLength: { duration: DRAW, ease: easings.out, delay: entered ? 0 : l.source.depth * COLUMN_DELAY },
                              opacity: { duration: durations.fast, ease: easings.out },
                            }
                      }
                      onAnimationComplete={() => setEntered(true)}
                    />
                  ))}
                </g>
                {/* Still hit paths own hover: never animated, at least 8 px wide, thin flows on top. */}
                <g fill="none" stroke="transparent">
                  {hitOrder.map((l) => (
                    <path
                      key={l.id}
                      d={l.path}
                      strokeWidth={Math.max(MIN_LINK_HIT, l.width)}
                      pointerEvents={shown ? "stroke" : "none"}
                      className="cursor-pointer"
                      onPointerEnter={(e) => point(e, l.id)}
                      onPointerMove={(e) => e.pointerType !== "touch" && rawActive !== l.id && point(e, l.id)}
                      onPointerDown={(e) => point(e, l.id)}
                    />
                  ))}
                </g>
                <g pointerEvents="none">
                  {layout.nodes.map((n) => (
                    <motion.rect
                      key={n.id}
                      x={n.x0}
                      width={n.x1 - n.x0}
                      rx={2}
                      fill={colorOf(n)}
                      initial={{ y: n.y0, height: Math.max(1, n.y1 - n.y0), opacity: 0 }}
                      animate={shown ? { y: n.y0, height: Math.max(1, n.y1 - n.y0), opacity: nodeLit(n) ? 1 : 0.3 } : undefined}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { y: geometry, height: geometry, opacity: { duration: entered ? durations.fast : durations.slow, ease: easings.out, delay: entered ? 0 : 0.1 + n.depth * COLUMN_DELAY } }
                      }
                    />
                  ))}
                </g>
                <g pointerEvents="none">
                  {layout.nodes.map((n) => {
                    const h = n.y1 - n.y0;
                    if (h < MIN_LABEL) return null;
                    const room = labelRoom(n.depth);
                    const text = fit(n.label, room);
                    if (!text) return null;
                    const last = columns > 1 && n.depth === columns - 1;
                    const x = last ? n.x0 - LABEL_GAP : n.x1 + LABEL_GAP;
                    const value = fmt(n.value);
                    const two = values && h >= MIN_LABEL * 2.4 && value.length * CHAR_W <= room;
                    return (
                      <motion.text
                        key={n.id}
                        x={x}
                        textAnchor={last ? "end" : "start"}
                        dominantBaseline="middle"
                        stroke="var(--kiln-panel)"
                        strokeWidth={4}
                        strokeLinejoin="round"
                        paintOrder="stroke"
                        className="text-caption"
                        initial={{ y: (n.y0 + n.y1) / 2, opacity: 0 }}
                        animate={shown ? { y: (n.y0 + n.y1) / 2, opacity: nodeLit(n) ? 1 : 0.35 } : undefined}
                        transition={reduce ? { duration: 0 } : { y: geometry, opacity: { duration: durations.base, ease: easings.out, delay: entered ? 0 : 0.2 + n.depth * COLUMN_DELAY } }}
                      >
                        <tspan x={x} dy={two ? "-0.6em" : 0} className="fill-ink font-medium">
                          {text}
                        </tspan>
                        {two && (
                          <tspan x={x} dy="1.2em" className="fill-ink-muted tabular-nums">
                            {value}
                          </tspan>
                        )}
                      </motion.text>
                    );
                  })}
                </g>
              </svg>

              <ul aria-label={fillLabel(text.nodes, { name })} className="pointer-events-none absolute inset-0">
                {layout.nodes.map((n) => {
                  const h = Math.max(1, n.y1 - n.y0);
                  const hit = Math.max(MIN_HIT, h + HIT_SLOP * 2);
                  return (
                    <li
                      key={n.id}
                      ref={(el) => {
                        if (el) items.current.set(n.id, el);
                        else items.current.delete(n.id);
                      }}
                      tabIndex={n.id === tabStop ? 0 : -1}
                      aria-label={nodeName(n)}
                      data-active={active?.type === "node" && active.node === n ? "" : undefined}
                      onKeyDown={(e) => onKeyDown(e, n)}
                      onFocus={(e) => {
                        setFocusId(n.id);
                        setActive(n.id);
                        setKeyboard(e.currentTarget.matches(":focus-visible"));
                      }}
                      onBlur={(e) => {
                        if (e.relatedTarget instanceof Node && e.currentTarget.parentElement?.contains(e.relatedTarget)) return;
                        setKeyboard(false);
                        setActive(null);
                      }}
                      onPointerEnter={(e) => point(e, n.id)}
                      onPointerDown={(e) => point(e, n.id)}
                      className={`absolute cursor-pointer rounded-mini ${ring}`}
                      style={{ left: n.x0 - HIT_SLOP, top: n.y0 + h / 2 - hit / 2, width: n.x1 - n.x0 + HIT_SLOP * 2, height: hit, pointerEvents: shown ? "auto" : "none" }}
                    />
                  );
                })}
              </ul>

              <AnimatePresence>
                {active && (
                  <motion.div
                    key="tip"
                    ref={tipRef}
                    aria-hidden
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.12 }}
                    style={{ left: tipLeft, top: tipTop }}
                    className="pointer-events-none absolute z-10 w-max min-w-[168px] max-w-[256px] rounded-control-sm bg-contrast p-3 shadow-floating"
                  >
                    {active.type === "node" ? (
                      <SankeyChartTipNode node={active.node} color={colorOf(active.node)} fmt={fmt} flowsOf={flowsOf} text={text} />
                    ) : (
                      <>
                        <p className={`text-caption font-medium leading-4 ${tipMuted}`}>
                          {active.link.source.label} → {active.link.target.label}
                        </p>
                        <p className="mt-1 text-body font-medium leading-5 tabular-nums text-on-contrast">{fmt(active.link.value)}</p>
                        <p className={`mt-0.5 text-caption leading-4 tabular-nums ${tipMuted}`}>
                          {fillLabel(text.share, { percent: percent(active.link.share), source: active.link.source.label })}
                        </p>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.flowColumn}</th>
                <th scope="col">{text.valueColumn}</th>
                <th scope="col">{text.shareColumn}</th>
              </tr>
            </thead>
            <tbody>
              {layout.links.map((l) => (
                <tr key={l.id}>
                  <th scope="row">
                    {fillLabel(text.flow, { from: l.source.label, to: l.target.label })}
                  </th>
                  <td>{fmt(l.value)}</td>
                  <td>{percent(l.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SankeyChartTipNode({
  node,
  color,
  fmt,
  flowsOf,
  text,
}: {
  node: FlowPlacedNode;
  color: string;
  fmt: (v: number) => string;
  flowsOf: (node: FlowPlacedNode, dir: "in" | "out") => FlowPlacedLink[];
  text: SankeyChartLabels;
}) {
  return (
    <>
      <p className={`flex items-center gap-2 text-caption font-medium leading-4 ${tipMuted}`}>
        <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: color }} />
        <span className="truncate">{node.label}</span>
      </p>
      <p className="mt-1 text-body font-medium leading-5 tabular-nums text-on-contrast">{fmt(node.value)}</p>
      {(["in", "out"] as const).map((dir) => {
        const own = flowsOf(node, dir);
        if (!own.length) return null;
        return (
          <div key={dir} className="mt-2 flex flex-col gap-0.5 text-caption leading-4">
            <span className={tipMuted}>{dir === "in" ? text.from : text.to}</span>
            {own.slice(0, MAX_FLOWS).map((l) => (
              <span key={l.id} className="flex items-center justify-between gap-3 text-on-contrast">
                <span className="truncate">{dir === "in" ? l.source.label : l.target.label}</span>
                <span className={`shrink-0 tabular-nums ${tipMuted}`}>{fmt(l.value)}</span>
              </span>
            ))}
            {own.length > MAX_FLOWS && <span className={tipMuted}>{fillLabel(text.more, { count: own.length - MAX_FLOWS })}</span>}
          </div>
        );
      })}
      {node.description && <p className={`mt-2 text-caption leading-4 ${tipMuted}`}>{node.description}</p>}
    </>
  );
}
