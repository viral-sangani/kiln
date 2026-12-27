/*!
 * Kiln · Porcelain · Treemap
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/treemap/treemap.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/treemap/tile.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; items as a plain nested list with optional ids; each
 * top-level branch tinted with Kiln's data colours in order, deeper for bigger tiles; a branch shows its children under
 * a header when there is room; labels and values only where they fit; detail in one tooltip on hover and focus; tiles
 * reached with the arrow keys (nearest tile in that direction), with a visible focus ring; drill-in with Enter or a
 * click, back out with Escape or the breadcrumbs, as a controlled or uncontrolled path; a hidden table of every node;
 * the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { chartText } from "../../../../core/charts-flow.js";

export interface TreemapItem {
  /** Unique among its siblings, used in the zoom path. Defaults to the label. */
  id?: string;
  /** The tile's name, e.g. "Europe". */
  label: string;
  /** A leaf's size, e.g. 182000. A branch's size is the sum of its children. */
  value?: number;
  /** Nested items, drawn inside this tile when there is room. */
  children?: TreemapItem[];
}

/** Every word Treemap writes or reads out. `{percent}`, `{count}` and the rest are filled in. */
export const treemapLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Treemap",
  /** Shown in place of the tiles when there is nothing to draw. */
  empty: "No data yet",
  /** The first breadcrumb, naming the whole. */
  root: "All",
  /** A tile's share of the level it sits in. */
  share: "{percent} of {whole}",
  /** How many tiles a level or a tile holds: one, then several. */
  item: "{count} item",
  items: "{count} items",
  /** After a tile's share, when it holds others. */
  inside: "{items} inside",
  /** Names the breadcrumb trail. */
  path: "{name} path",
  /** Read once a tile has focus. */
  hint: "Arrow keys move between tiles.",
  /** Added to the hint when tiles hold others. */
  drillHint: "Enter zooms into a tile that holds others, Escape zooms out.",
  /** Heads the data table's columns. */
  itemColumn: "Item",
  valueColumn: "Value",
  shareColumn: "Share",
};

export type TreemapLabels = typeof treemapLabels;

export interface TreemapProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The top-level items. */
  items: TreemapItem[];
  /** Names the chart for screen readers, e.g. "Revenue by region". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Revenue by region". */
  title?: string;
  /** Under the title, e.g. "Fiscal year 2026". */
  description?: string;
  /** Formats sizes, e.g. "$1.2M". */
  format?: (value: number) => string;
  /** Tile area height in px (default 320). The width follows the container. */
  height?: number;
  /** Branches zoom in on click or Enter (default true). */
  drill?: boolean;
  /** The ids from the top to the branch that fills the view; [] is the top. */
  zoom?: string[];
  defaultZoom?: string[];
  onZoomChange?: (path: string[]) => void;
  /** Replaces any of the words the chart writes, e.g. `{ root: "All rivers" }`. */
  labels?: Partial<TreemapLabels>;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}

type Rect = { x: number; y: number; w: number; h: number };
type Node = { id: string; key: string; label: string; value: number; path: string[]; names: string[]; hue: number; children: Node[] };

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const GAP = 2;
const HEADER = 22;
const PAD = 3;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function build(items: TreemapItem[], path: string[], names: string[], hue: number | null): Node[] {
  const seen = new Map<string, number>();
  return items.map((item, i) => {
    const base = item.id ?? item.label;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const id = count ? `${base}~${count}` : base;
    const at = [...path, id];
    const own = hue ?? i;
    const children = build(item.children ?? [], at, [...names, item.label], own);
    const value = children.length ? children.reduce((a, c) => a + c.value, 0) : Math.max(0, Number.isFinite(item.value) ? (item.value ?? 0) : 0);
    return { id, key: at.join("/"), label: item.label, value, path: at, names: [...names, item.label], hue: own, children };
  });
}

/** Squarified layout: rows along the short side, each closed when one more tile would make the worst aspect ratio worse. */
function squarify(nodes: Node[], rect: Rect) {
  const out = new Map<string, Rect>();
  const list = nodes.filter((n) => n.value > 0).sort((a, b) => b.value - a.value);
  const total = list.reduce((a, n) => a + n.value, 0);
  if (!total || rect.w <= 0 || rect.h <= 0) return out;
  const scale = (rect.w * rect.h) / total;
  let { x, y, w, h } = rect;
  let i = 0;
  const worst = (row: number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return Math.max((side * side * Math.max(...row)) / (sum * sum), (sum * sum) / (side * side * Math.min(...row)));
  };
  while (i < list.length) {
    const side = Math.min(w, h);
    const row = [list[i].value * scale];
    let j = i + 1;
    while (j < list.length) {
      const next = [...row, list[j].value * scale];
      if (worst(next, side) > worst(row, side)) break;
      row.push(list[j].value * scale);
      j++;
    }
    const sum = row.reduce((a, b) => a + b, 0);
    if (w >= h) {
      const cw = sum / h;
      let cy = y;
      for (let k = i; k < j; k++) {
        const th = (list[k].value * scale) / cw;
        out.set(list[k].key, { x, y: cy, w: cw, h: th });
        cy += th;
      }
      x += cw;
      w -= cw;
    } else {
      const rh = sum / w;
      let cx = x;
      for (let k = i; k < j; k++) {
        const tw = (list[k].value * scale) / rh;
        out.set(list[k].key, { x: cx, y, w: tw, h: rh });
        cx += tw;
      }
      y += rh;
      h -= rh;
    }
    i = j;
  }
  return out;
}

/** A rough width for a line of text at the label sizes, so a tile shows a value whole or not at all. */
const textWidth = (text: string, perChar: number) => text.length * perChar;
const textFits = (text: string, width: number, perChar: number, padding = 16) => textWidth(text, perChar) + padding <= width;
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Inset by `by`, rounded to 0.01 px so a page built on a server writes the same numbers as the browser. */
const shrink = (r: Rect, by: number): Rect => ({ x: r2(r.x + by / 2), y: r2(r.y + by / 2), w: r2(Math.max(0, r.w - by)), h: r2(Math.max(0, r.h - by)) });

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

const ring = "outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:ring-offset-panel";

export function Treemap({
  items,
  label,
  title,
  description,
  format,
  height = 320,
  drill = true,
  zoom: zoomProp,
  defaultZoom = [],
  onZoomChange,
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: TreemapProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [stageRef, width] = useWidth(560);
  const inView = useInView(stageRef, { once: true, amount: 0.25 });
  const shown = inView || reduce;
  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }), [locale]);
  const text = { ...treemapLabels, ...labels };
  const rootLabel = text.root;
  const plural = useMemo(() => new Intl.PluralRules(locale), [locale]);
  const itemsText = (count: number) => chartText(plural.select(count) === "one" ? text.item : text.items, { count: count.toLocaleString(locale) });
  const name = label ?? title ?? text.chart;

  const roots = useMemo(() => build(items, [], [], null), [items]);
  const rootValue = roots.reduce((a, n) => a + n.value, 0);
  const all = useMemo(() => {
    const out: Node[] = [];
    const walk = (list: Node[]) => list.forEach((n) => (out.push(n), walk(n.children)));
    walk(roots);
    return out;
  }, [roots]);
  const byKey = useMemo(() => new Map(all.map((n) => [n.key, n])), [all]);
  const nested = all.some((n) => n.children.length > 0);

  // The zoom path, controlled or not; a path that no longer leads to a branch falls back to its deepest valid part.
  const [own, setOwn] = useState<string[]>(defaultZoom);
  const wanted = zoomProp ?? own;
  const trail: Node[] = [];
  for (let i = 1; i <= wanted.length; i++) {
    const node = byKey.get(wanted.slice(0, i).join("/"));
    if (!node || !node.children.length) break;
    trail.push(node);
  }
  const center = trail[trail.length - 1] ?? null;
  const level = center ? center.children : roots;
  const levelValue = center ? center.value : rootValue;
  const [announce, setAnnounce] = useState("");
  const zoomTo = (path: string[]) => {
    if (zoomProp === undefined) setOwn(path);
    onZoomChange?.(path);
    // The tiles change under a still pointer and may take the focused one away, so neither detail applies any more.
    setHover(null);
    setFocused(null);
    const node = byKey.get(path.join("/"));
    const now = node ?? null;
    const kids = now ? now.children : roots;
    setAnnounce(`${now ? now.names.join(", ") : rootLabel}: ${fmt(now ? now.value : rootValue)}, ${itemsText(kids.length)}`);
  };

  // Layout: the current level fills the stage; a branch with room holds its children under a header.
  const view: Rect = { x: 0, y: 0, w: width, h: height };
  const tiles = squarify(level, view);
  const order = level.filter((n) => tiles.has(n.key)).sort((a, b) => b.value - a.value);
  const inner = (node: Node, r: Rect) => {
    if (!node.children.length || r.w < 96 || r.h < 64) return new Map<string, Rect>();
    return squarify(node.children, { x: PAD, y: HEADER, w: r.w - PAD * 2, h: r.h - HEADER - PAD });
  };
  const siblingsMax = Math.max(1, ...level.map((n) => n.value));
  const fill = (node: Node, peak: number) => `color-mix(in oklab, ${PALETTE[node.hue % PALETTE.length]} ${Math.round(14 + 26 * clamp(node.value / peak, 0, 1))}%, var(--kiln-inset))`;
  const share = (node: Node) => {
    const parent = node.path.length > 1 ? byKey.get(node.path.slice(0, -1).join("/")) : null;
    const of = parent ? parent.value : rootValue;
    return { pct: of ? node.value / of : 0, of: parent ? parent.label : rootLabel };
  };
  const describe = (node: Node) => {
    const s = share(node);
    return `${node.label}: ${fmt(node.value)}, ${chartText(text.share, { percent: percent.format(s.pct), whole: s.of })}${node.children.length ? `, ${chartText(text.inside, { items: itemsText(node.children.length) })}` : ""}`;
  };

  // Hover and focus: one tile (or a tile inside a branch) shows its detail.
  const [hover, setHover] = useState<{ key: string; x: number; y: number } | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [tabKey, setTabKey] = useState<string | null>(null);
  const tabStop = tabKey && order.some((n) => n.key === tabKey) ? tabKey : (order[0]?.key ?? null);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const [pendingFocus, setPendingFocus] = useState(false);
  const activeKey = hover?.key ?? focused;
  const activeNode = activeKey ? (byKey.get(activeKey) ?? null) : null;

  const onPointerMove = (e: PointerEvent<HTMLDivElement>, key: string) => {
    if (e.pointerType !== "mouse") return;
    e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (box) setHover({ key, x: e.clientX - box.left, y: e.clientY - box.top });
  };

  const focusTile = (key: string | undefined) => {
    if (!key) return;
    setTabKey(key);
    refs.current.get(key)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, node: Node) => {
    setHover(null); // the keyboard takes over the tooltip from the pointer
    const dirs: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    if (e.key in dirs) {
      e.preventDefault();
      // The nearest tile whose centre lies that way, favouring ones straight ahead.
      const [dx, dy] = dirs[e.key];
      const o = tiles.get(node.key)!;
      const ox = o.x + o.w / 2;
      const oy = o.y + o.h / 2;
      let best: Node | null = null;
      let score = Infinity;
      for (const other of order) {
        if (other.key === node.key) continue;
        const r = tiles.get(other.key)!;
        const vx = r.x + r.w / 2 - ox;
        const vy = r.y + r.h / 2 - oy;
        const along = vx * dx + vy * dy;
        const across = Math.abs(vx * dy - vy * dx);
        if (along <= 1) continue;
        const s = along + across * 1.5;
        if (s < score) {
          score = s;
          best = other;
        }
      }
      if (best) focusTile(best.key);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusTile((e.key === "Home" ? order[0] : order[order.length - 1])?.key);
    } else if ((e.key === "Enter" || e.key === " ") && drill && node.children.length) {
      e.preventDefault();
      zoomTo(node.path);
      setTabKey(null);
      setPendingFocus(true);
    } else if ((e.key === "Escape" || e.key === "Backspace") && center) {
      e.preventDefault();
      zoomTo(center.path.slice(0, -1));
      setTabKey(center.key);
      setPendingFocus(true);
    }
  };
  // After a zoom by keyboard or the breadcrumbs, focus lands on the new level's tab stop.
  useLayoutEffect(() => {
    if (!pendingFocus || !tabStop) return;
    refs.current.get(tabStop)?.focus();
    setPendingFocus(false);
  }, [pendingFocus, tabStop]);

  // The tooltip: by the pointer, or by the tile in focus; flipped and clamped to stay inside the stage.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tipSize, setTipSize] = useState({ w: 200, h: 72 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (el && el.offsetWidth > 0 && (el.offsetWidth !== tipSize.w || el.offsetHeight !== tipSize.h)) setTipSize({ w: el.offsetWidth, h: el.offsetHeight });
  }, [activeKey, tipSize.w, tipSize.h]);
  let tipStyle: CSSProperties = {};
  if (activeNode) {
    const r = tiles.get(activeNode.key);
    const ax = hover ? hover.x : r ? r.x + r.w / 2 : 0;
    const ay = hover ? hover.y : r ? r.y + Math.min(r.h / 2, 28) : 0;
    let left = ax + 14;
    if (left + tipSize.w > width) left = ax - 14 - tipSize.w;
    let top = ay + 14;
    if (top + tipSize.h > height) top = ay - 14 - tipSize.h;
    tipStyle = { left: clamp(left, 0, Math.max(0, width - tipSize.w)), top: clamp(top, 0, Math.max(0, height - tipSize.h)) };
  }

  const appear = reduce ? { initial: false as const } : { initial: { opacity: 0, scale: 0.97 } };
  const empty = !order.length;

  return (
    <div className={`flex w-full min-w-0 flex-col gap-3 ${className}`} {...rest}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {nested && drill && (
        <nav aria-label={chartText(text.path, { name })} className="flex min-w-0 items-center justify-between gap-3">
          <ol className="flex min-w-0 flex-wrap items-center gap-x-1 text-label leading-5">
            {[null, ...trail].map((node, i, list) => {
              const crumb = node ? node.label : rootLabel;
              const current = i === list.length - 1;
              return (
                <li key={node?.key ?? ""} className="flex min-w-0 items-center gap-x-1">
                  {i > 0 && (
                    <span aria-hidden className="text-ink-faint">
                      /
                    </span>
                  )}
                  {current ? (
                    <span aria-current="location" className="truncate px-1 font-medium text-ink">
                      {crumb}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        // The button becomes the current crumb, so focus moves to the tile it came out of.
                        zoomTo(node ? node.path : []);
                        setTabKey(list[i + 1]?.key ?? null);
                        setPendingFocus(true);
                      }}
                      className="inline-flex h-7 items-center truncate rounded-control-xs px-1.5 text-ink-muted transition-colors hover:bg-tint hover:text-ink outline-none focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      {crumb}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <span className="shrink-0 text-label font-medium leading-5 text-ink tabular-nums">{fmt(levelValue)}</span>
        </nav>
      )}

      <div
        ref={stageRef}
        className="relative [contain:inline-size]"
        style={{ height }}
        onPointerLeave={() => setHover(null)}
      >
        {empty ? (
          <p className="grid h-full place-items-center rounded-nested bg-inset text-label leading-5 text-ink-muted">{text.empty}</p>
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={center?.key ?? ""}
              role="list"
              aria-label={`${name}, ${center ? center.names.join(", ") : rootLabel}`}
              aria-describedby={`${uid}-hint`}
              className="absolute inset-0"
              {...appear} animate={{ opacity: shown ? 1 : 0, scale: 1 }} exit={{ opacity: 0 }} transition={reduce ? { duration: 0 } : springs.glide}>
              {order.map((node) => {
                const r = shrink(tiles.get(node.key)!, GAP);
                const kids = inner(node, r);
                const value = fmt(node.value);
                const showName = r.w >= 56 && r.h >= 28;
                // A tall tile stacks name and value; a short one puts them on one row. A value shows only whole.
                const stacked = !kids.size && r.h >= 48;
                const showValue = showName && (stacked ? textFits(value, r.w, 7) : textFits(value, r.w - Math.min(textWidth(node.label, 7.5), 96) - 8, 7));
                const isActive = activeKey === node.key;
                const peak = Math.max(1, ...node.children.map((c) => c.value));
                return (
                  <div
                    key={node.key}
                    ref={(el) => {
                      if (el) refs.current.set(node.key, el);
                      else refs.current.delete(node.key);
                    }}
                    role="listitem"
                    tabIndex={node.key === tabStop ? 0 : -1}
                    aria-label={describe(node)}
                    className={`absolute overflow-hidden rounded-mini ${drill && node.children.length ? "cursor-zoom-in" : "cursor-default"} ${ring}`}
                    style={{
                      left: r.x,
                      top: r.y,
                      width: r.w,
                      height: r.h,
                      background: fill(node, siblingsMax),
                      boxShadow: isActive ? "inset 0 0 0 1.5px var(--kiln-ink-muted)" : undefined,
                    }}
                    onPointerMove={(e) => onPointerMove(e, node.key)}
                    onClick={() => {
                      if (drill && node.children.length) zoomTo(node.path);
                    }}
                    onFocus={() => {
                      setTabKey(node.key);
                      setFocused(node.key);
                    }}
                    onBlur={() => setFocused(null)}
                    onKeyDown={(e) => onKeyDown(e, node)}
                  >
                    <div aria-hidden className={`flex min-w-0 px-2 text-ink ${stacked ? "flex-col pt-1.5" : "h-[22px] items-center justify-between gap-2"}`}>
                      {showName && <span className="truncate text-label font-medium leading-5">{node.label}</span>}
                      {showValue && <span className="shrink-0 text-caption leading-4 tabular-nums">{value}</span>}
                    </div>
                    {[...kids].map(([key, kr]) => {
                      const child = byKey.get(key)!;
                      const cr = shrink(kr, GAP);
                      const fits = cr.w >= 48 && cr.h >= 24;
                      const childValue = fmt(child.value);
                      return (
                        <div
                          key={key}
                          aria-hidden
                          className="absolute overflow-hidden rounded-micro px-1.5 pt-1"
                          style={{
                            left: cr.x,
                            top: cr.y,
                            width: cr.w,
                            height: cr.h,
                            background: fill(child, peak),
                            // A hairline keeps neighbours apart when their tint matches the branch behind them.
                            boxShadow: activeKey === key ? "inset 0 0 0 1.5px var(--kiln-ink-muted)" : "inset 0 0 0 1px var(--kiln-line-soft)",
                          }}
                          onPointerMove={(e) => onPointerMove(e, key)}
                        >
                          {fits && <span className="block truncate text-caption leading-4 text-ink">{child.label}</span>}
                          {fits && cr.h >= 40 && textFits(childValue, cr.w, 7, 12) && <span className="block text-caption leading-4 text-ink tabular-nums">{childValue}</span>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}

        <AnimatePresence>
          {activeNode && (
            <motion.div
              key="tip"
              ref={tipRef}
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.12 }}
              style={tipStyle}
              className="pointer-events-none absolute z-30 w-max max-w-[240px] min-w-[150px] rounded-control-sm bg-contrast p-3 shadow-floating"
            >
              <p className="truncate text-caption font-medium leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{[rootLabel, ...activeNode.names.slice(0, -1)].join(" / ")}</p>
              <p className="mt-1.5 flex items-baseline gap-3 text-label leading-5">
                <span className="min-w-0 flex-1 truncate text-on-contrast">{activeNode.label}</span>
                <span className="font-medium tabular-nums text-on-contrast">{fmt(activeNode.value)}</span>
              </p>
              <p className="text-caption leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)] tabular-nums">
                {chartText(text.share, { percent: percent.format(share(activeNode).pct), whole: share(activeNode).of })}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!empty && (
        <>
          <p id={`${uid}-hint`} className="sr-only">
            {drill && nested ? `${text.hint} ${text.drillHint}` : text.hint}
          </p>
          <p role="status" className="sr-only">
            {announce}
          </p>
          {/* A table ignores the 1px width of sr-only, so a wrapper clips it and the page never scrolls sideways. */}
          <div className="sr-only">
            <table>
              <caption>{name}</caption>
              <thead>
                <tr>
                  <th scope="col">{text.itemColumn}</th>
                  <th scope="col">{text.valueColumn}</th>
                  <th scope="col">{text.shareColumn}</th>
                </tr>
              </thead>
              <tbody>
                {all.map((node) => (
                  <tr key={node.key}>
                    <th scope="row">{node.names.join(" / ")}</th>
                    <td>{fmt(node.value)}</td>
                    <td>{chartText(text.share, { percent: percent.format(share(node).pct), whole: share(node).of })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
