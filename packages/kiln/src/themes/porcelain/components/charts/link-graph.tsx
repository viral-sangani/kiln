/*!
 * Kiln · Porcelain · Link graph
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/link-graph.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; any nodes and links come in as props, with the relation as a series in
 * Kiln's data colours and the type as a group the panel filters by, both read from the data; nodes without places are
 * laid out for you; the view and the selected node as values you can control; built on Segmented control, Input,
 * Checkbox and Icon button; the map is described for screen readers, a selection is announced, and the search is the
 * keyboard way to any node; dimmed hub names hide instead of fading below contrast; Escape clears the search, then the
 * selection, and is then used up; the morph eases through the shared hook and jumps with reduced motion.
 */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode, type WheelEvent } from "react";
import { Box, ExternalLink, Minus, Plus, RotateCcw, Search, Share2, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { chartText } from "../../../../core/charts-flow.js";
import { useControllableState } from "../../../../core/state.js";
import { LINK_GRAPH_HOME, chartClamp, linkGraphLayout, linkGraphProject, linkGraphZoom, useChartMorph, type LinkGraphCamera } from "../../../../core/charts-cards.js";
import { IconButton } from "../actions/icon-button.js";
import { Checkbox } from "../choice/checkbox.js";
import { SegmentedControl } from "../choice/segmented-control.js";
import { Input } from "../text-entry/input.js";

export interface LinkGraphNode {
  /** Unique id, used by links, e.g. "webhooks". */
  id: string;
  /** The name shown and searched, e.g. "Webhooks". */
  label: string;
  /** A type the panel can filter by, e.g. "Blog". */
  group?: string;
  /** The id of the series that colours it, e.g. "links". Defaults to the first series. */
  series?: string;
  /** A hub: drawn larger with its name showing, and the nodes linked to it gather round it. */
  hub?: boolean;
  /** Dot radius in drawing units, e.g. 6 (default 3.5; hubs 8, the centre 13). */
  size?: number;
  /** Place across, in a space of about −1 to 1, e.g. 0.4. Leave x and y out and the graph lays itself out. */
  x?: number;
  /** Place down, about −1 to 1, e.g. −0.2. */
  y?: number;
  /** Depth for the 3D view, about −1 to 1, e.g. 0.5. Defaults to a small scatter. */
  z?: number;
  /** Opens from the details card, e.g. "https://example.com/docs/webhooks". */
  href?: string;
}

export interface LinkGraphLink {
  /** The id of one node it joins, e.g. "home". */
  source: string;
  /** The id of the other node, e.g. "pricing". */
  target: string;
  /** How strong the tie is: 1 (default) is a hairline, 3 or more a thick line. */
  weight?: number;
}

export interface LinkGraphSeries {
  /** What nodes name in `series`, e.g. "links". */
  id: string;
  /** In the panel, e.g. "Who links to us". */
  label: string;
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

/** Flat map you pan, or a 3D cloud you orbit. */
export type LinkGraphView = "map" | "3d";

/** Every word Link graph writes or reads out. `{unit}` is `unit.one`, `{units}` is `unit.other`; `{count}` and the rest are filled in. */
export const linkGraphLabels = {
  /** The map's name when it has no `title` or `label`. */
  chart: "Link graph",
  /** Shown instead of the map when there are no nodes. */
  empty: "Nothing to map yet",
  /** Opens the summary read by screen readers; `{nodes}` is the count and its unit. */
  overview: "{nodes} and {links} links",
  /** After the overview when the map has a centre. */
  around: "around {centre}",
  /** The hubs in the summary, and one hub. */
  hubs: "Hubs: {list}.",
  hubLinks: "{hub} ({count} links)",
  /** Ends the summary. */
  searchHint: "Search to select a {unit}.",
  /** A hub's kind in the panel. */
  hub: "Hub",
  /** The view switch and its options. */
  view: "View",
  map: "Map",
  threeD: "3D",
  /** Names the map for screen readers; `{view}` is `mapView` or `threeD`. */
  graph: "{name}, {view} view",
  mapView: "map",
  /** What screen readers call the map. */
  role: "network graph",
  /** The zoom buttons. */
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  reset: "Reset view",
  /** The key under the map. */
  oneNode: "One {unit}",
  oneLink: "One link",
  strongLink: "Strong link",
  /** The search field. */
  search: "Search {units}",
  placeholder: "Name of a page or site",
  match: "{count} match",
  matches: "{count} matches",
  pickFirst: "{matches} · Enter selects {node}",
  noMatch: "No {units} match",
  /** The selected node's panel. */
  clear: "Clear selection",
  connection: "{count} connection",
  connections: "{count} connections",
  noConnections: "No connections",
  connectedHubs: "Connected hubs",
  open: "Open {unit}",
  selected: "{node} selected, {connections}",
  /** The filters. */
  filter: "Filter by type",
  showAll: "Show all",
  show: "Show",
  /** The help line under the panel; `{drag}` is `dragPan` or `dragOrbit`. */
  help: "Click a {unit} for details. {drag}, scroll or pinch to zoom.",
  dragPan: "Drag to pan",
  dragOrbit: "Drag to orbit",
  /** The keys, read once the map has focus; `{how}` is `keysPan` or `keysOrbit`. */
  keys: "{how}; plus and minus zoom, 0 resets, Escape clears the selection.",
  keysPan: "Drag or use the arrow keys to pan",
  keysOrbit: "Drag or use the arrow keys to orbit",
};

export type LinkGraphLabels = typeof linkGraphLabels;

export interface LinkGraphProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The sites, people or things on the map. */
  nodes: LinkGraphNode[];
  /** Who links to whom. Links to unknown ids are left out. */
  links: LinkGraphLink[];
  /** The relations that colour the nodes, with their labels, e.g. `[{ id: "links", label: "Who links to us" }]`.
   *  Defaults to the series ids the nodes use. */
  series?: LinkGraphSeries[];
  /** The id of the node the map is about; its name sits on a dark pill. Defaults to the first hub. */
  center?: string;
  /** Heading above the map, e.g. "Link map". */
  title?: string;
  /** Under the title, e.g. "Which pages link to which". */
  description?: ReactNode;
  /** Names the map for screen readers, e.g. "Links between help centre pages". Defaults to the title. */
  label?: string;
  /** The selected node's id, or null, when you control it. */
  selected?: string | null;
  /** The node selected at first when uncontrolled. */
  defaultSelected?: string | null;
  /** Called with the id of the node picked (by click, search or a hub chip), or null when the selection clears. */
  onSelectedChange?: (id: string | null) => void;
  /** The map or the 3D view, when you control it. */
  view?: LinkGraphView;
  /** The view at first when uncontrolled (default "map"). */
  defaultView?: LinkGraphView;
  /** Called with the new view when someone switches. */
  onViewChange?: (view: LinkGraphView) => void;
  /** What a node is, for one and for several (default site, sites). */
  unit?: { one: string; other: string };
  /** Replaces any of the words the map writes, e.g. `{ filter: "Filter by line" }`. */
  labels?: Partial<LinkGraphLabels>;
  /** Locale for the counts, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const W = 1000;
const H = 680;
const SCALE = 330; // unit space → drawing units
const EDGE = "var(--kiln-rail-strong)";
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

export function LinkGraph({
  nodes,
  links,
  series: seriesProp,
  center: centerProp,
  title,
  description,
  label,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  view: viewProp,
  defaultView = "map",
  onViewChange,
  unit: noun = { one: "site", other: "sites" },
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: LinkGraphProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [view, setView] = useControllableState<LinkGraphView>(viewProp, defaultView, onViewChange);
  const [t, tNow] = useChartMorph(view === "3d", reduce);
  const [rawSelected, setSelected] = useControllableState<string | null>(selectedProp, defaultSelected, onSelectedChange);
  const [cam, setCam] = useState<LinkGraphCamera>(LINK_GRAPH_HOME);
  const [hover, setHover] = useState<number | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [off, setOff] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: boolean; x: number; y: number; node: number | null } | null>(null);
  const [narrow, setNarrow] = useState(false);

  // Narrow stages go square and crop to the ring, so the graph keeps its size instead of shrinking to a strip.
  useEffect(() => {
    const el = stage.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setNarrow(entry.contentRect.width < 520);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const vb = narrow ? { x: (W - 690) / 2, y: (H - 690) / 2, w: 690, h: 690 } : { x: 0, y: 0, w: W, h: H };

  // The page must not scroll while the wheel zooms the stage; React's wheel listener is passive.
  useEffect(() => {
    const el = stage.current;
    const stop = (e: globalThis.WheelEvent) => e.preventDefault();
    el?.addEventListener("wheel", stop, { passive: false });
    return () => el?.removeEventListener("wheel", stop);
  }, []);

  const index = useMemo(() => new Map(nodes.map((n, i) => [n.id, i])), [nodes]);
  const edges = useMemo(
    () =>
      links.flatMap((l) => {
        const a = index.get(l.source);
        const b = index.get(l.target);
        return a === undefined || b === undefined || a === b ? [] : [{ a, b, weight: Math.max(1, l.weight ?? 1) }];
      }),
    [links, index],
  );
  const neighbours = useMemo(() => {
    const map = nodes.map(() => new Set<number>());
    for (const e of edges) {
      map[e.a].add(e.b);
      map[e.b].add(e.a);
    }
    return map;
  }, [nodes, edges]);
  const places = useMemo(() => linkGraphLayout(nodes, links), [nodes, links]);
  const series = useMemo<LinkGraphSeries[]>(() => {
    if (seriesProp?.length) return seriesProp;
    const ids = [...new Set(nodes.map((n) => n.series).filter((s): s is string => !!s))];
    return ids.length ? ids.map((id) => ({ id, label: id })) : [{ id: "", label: noun.other[0].toUpperCase() + noun.other.slice(1) }];
  }, [seriesProp, nodes, noun.other]);
  const seriesOf = (n: LinkGraphNode) => Math.max(0, series.findIndex((s) => s.id === (n.series ?? series[0].id)));
  const colorOf = (n: LinkGraphNode) => {
    const k = seriesOf(n);
    return series[k].color ?? PALETTE[k % PALETTE.length];
  };
  const groups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of nodes) if (!n.hub && n.group) counts.set(n.group, (counts.get(n.group) ?? 0) + 1);
    return [...counts];
  }, [nodes]);
  const centre = centerProp !== undefined && index.has(centerProp) ? index.get(centerProp)! : Math.max(0, nodes.findIndex((n) => n.hub));
  const sizeOf = (i: number) => nodes[i].size ?? (i === centre && nodes[i].hub ? 13 : nodes[i].hub ? 8 : 3.5);

  const selected = rawSelected !== null && index.has(rawSelected) ? index.get(rawSelected)! : null;
  const q = query.trim().toLowerCase();
  const matches = q ? nodes.flatMap((n, i) => (n.label.toLowerCase().includes(q) ? [i] : [])) : [];
  const visible = (i: number) => {
    const n = nodes[i];
    return !!n.hub || ((!n.group || !hidden.has(n.group)) && !off.has(series[seriesOf(n)].id));
  };
  const focusNode = selected ?? hover;
  const lit = focusNode === null ? null : new Set([focusNode, ...neighbours[focusNode]]);

  const points = useMemo(() => places.map((p) => linkGraphProject(p, t, cam, W, H, SCALE)), [places, t, cam]);
  const order = useMemo(() => [...places.keys()].sort((a, b) => points[b].depth - points[a].depth), [places, points]);

  const toDrawing = (clientX: number, clientY: number) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: vb.x + ((clientX - box.left) / Math.max(box.width, 1)) * vb.w, y: vb.y + ((clientY - box.top) / Math.max(box.height, 1)) * vb.h, k: vb.w / Math.max(box.width, 1) };
  };
  const zoomAt = (factor: number, vx = W / 2, vy = H / 2) => setCam((c) => linkGraphZoom(c, factor, vx, vy, W, H));
  const pick = (i: number) => {
    setSelected(nodes[i].id);
    // Bring it to the middle, so a search result is never off-screen.
    if (tNow.current < 0.5) setCam((c) => ({ ...c, panX: c.panX - (points[i].x - W / 2), panY: c.panY - (points[i].y - H / 2) }));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    // Read the pressed node from the press itself: hover can be stale, and a touch has no hover at all.
    const hit = (e.target as Element).closest?.("[data-node]");
    const node = hit ? Number(hit.getAttribute("data-node")) : null;
    stage.current?.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = { moved: false, x: e.clientX, y: e.clientY, node };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const lastAt = pointers.current.get(e.pointerId);
    if (!lastAt || !drag.current) return;
    const all = [...pointers.current.entries()];
    if (all.length === 2) {
      // Pinch: the change in finger distance is the zoom.
      const other = all.find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(lastAt.x - other.x, lastAt.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 0) zoomAt(after / before);
      drag.current.moved = true;
    } else {
      const dx = e.clientX - lastAt.x;
      const dy = e.clientY - lastAt.y;
      if (dx || dy) {
        // More than a few pixels from the press makes it a drag, not a click.
        if (Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) > 4) drag.current.moved = true;
        const { k } = toDrawing(e.clientX, e.clientY);
        // Flat: drag pans. 3D: drag orbits.
        setCam((c) => (tNow.current > 0.5 ? { ...c, yaw: c.yaw + dx * 0.008, pitch: chartClamp(c.pitch - dy * 0.006, -1.1, 1.1) } : { ...c, panX: c.panX + dx * k, panY: c.panY + dy * k }));
      }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      // A press that didn't move is a click: on a node it selects, on empty space it clears.
      if (drag.current && !drag.current.moved) {
        const node = drag.current.node;
        setSelected(node === null ? null : nodes[node].id);
      }
      drag.current = null;
    }
  };
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    const { x, y } = toDrawing(e.clientX, e.clientY);
    zoomAt(Math.exp(-e.deltaY * 0.0015), x, y);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const step = 40;
    const orbit = tNow.current > 0.5;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => setCam((c) => (orbit ? { ...c, yaw: c.yaw - 0.12 } : { ...c, panX: c.panX + step })),
      ArrowRight: () => setCam((c) => (orbit ? { ...c, yaw: c.yaw + 0.12 } : { ...c, panX: c.panX - step })),
      ArrowUp: () => setCam((c) => (orbit ? { ...c, pitch: chartClamp(c.pitch + 0.1, -1.1, 1.1) } : { ...c, panY: c.panY + step })),
      ArrowDown: () => setCam((c) => (orbit ? { ...c, pitch: chartClamp(c.pitch - 0.1, -1.1, 1.1) } : { ...c, panY: c.panY - step })),
      "+": () => zoomAt(1.2),
      "=": () => zoomAt(1.2),
      "-": () => zoomAt(1 / 1.2),
      "0": () => setCam(LINK_GRAPH_HOME),
    };
    const run = moves[e.key];
    if (run) {
      e.preventDefault();
      run();
    } else if (e.key === "Escape" && selected !== null) {
      e.preventDefault();
      setSelected(null);
    }
  };

  const pct = (p: { x: number; y: number }) => ({ left: `${((p.x - vb.x) / vb.w) * 100}%`, top: `${((p.y - vb.y) / vb.h) * 100}%` });
  const sel = selected === null ? null : nodes[selected];
  const tipNode = hover !== null && hover !== selected ? hover : null;
  const text = { ...linkGraphLabels, ...labels };
  const plural = new Intl.PluralRules(locale);
  const one = (n: number) => plural.select(n) === "one";
  const num = (n: number) => n.toLocaleString(locale);
  const say = (template: string, values: Record<string, string | number> = {}) => chartText(template, { unit: noun.one, units: noun.other, ...values });
  const connectionsText = (n: number) => (n ? say(one(n) ? text.connection : text.connections, { count: num(n) }) : text.noConnections);
  const matchesText = (n: number) => say(one(n) ? text.match : text.matches, { count: num(n) });
  const name = label ?? title ?? text.chart;
  const hubs = nodes.flatMap((n, i) => (n.hub ? [i] : []));
  const centreLabel = nodes[centre]?.label ?? "";
  const summary = nodes.length
    ? `${say(text.overview, { nodes: `${num(nodes.length)} ${one(nodes.length) ? noun.one : noun.other}`, links: num(edges.length) })}${centreLabel ? ` ${say(text.around, { centre: centreLabel })}` : ""}. ${
        hubs.length ? say(text.hubs, { list: hubs.map((i) => say(text.hubLinks, { hub: nodes[i].label, count: num(neighbours[i].size) })).join(", ") }) : ""
      } ${say(text.searchHint)}`
    : text.empty;
  const seriesName = (n: LinkGraphNode) => (n.hub ? text.hub : series.length > 1 ? series[seriesOf(n)].label : "");
  const how = view === "3d" ? text.keysOrbit : text.keysPan;

  if (!nodes.length) {
    return (
      <div className={`flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
        {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
        <p role="status" className="grid min-h-40 place-items-center rounded-nested bg-inset px-4 text-label leading-5 text-ink-muted">
          {text.empty}
        </p>
      </div>
    );
  }

  return (
    <div className={`@container flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
        <SegmentedControl
          aria-label={text.view}
          size="sm"
          options={[
            { value: "map", label: text.map, icon: <Share2 /> },
            { value: "3d", label: text.threeD, icon: <Box /> },
          ]}
          value={view}
          onValueChange={(v) => setView(v as LinkGraphView)}
        />
      </div>

      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_232px]">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="relative">
            <div
              ref={stage}
              tabIndex={0}
              role="group"
              aria-roledescription={text.role}
              aria-label={say(text.graph, { name, view: view === "3d" ? text.threeD : text.mapView })}
              aria-describedby={`${uid}-summary ${uid}-keys`}
              onKeyDown={onKey}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onWheel={onWheel}
              onPointerLeave={() => {
                if (!drag.current) setHover(null);
              }}
              className={`relative touch-none select-none overflow-hidden rounded-nested bg-inset ${narrow ? "aspect-square" : "aspect-[1000/680]"} ${
                t > 0.5 ? "cursor-grab active:cursor-grabbing" : "cursor-move"
              } ${ring}`}
            >
              <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} aria-hidden className="absolute inset-0 size-full">
                <g>
                  {edges.map((e, i) => {
                    if (!visible(e.a) || !visible(e.b)) return null;
                    const a = points[e.a];
                    const b = points[e.b];
                    const on = lit ? lit.has(e.a) && lit.has(e.b) && (e.a === focusNode || e.b === focusNode) : true;
                    const fade = 1 - t * chartClamp((a.depth + b.depth) / 2 + 0.4) * 0.55;
                    return (
                      <line
                        key={i}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={on && lit ? "var(--kiln-signal)" : EDGE}
                        strokeWidth={(e.weight >= 3 ? 2.2 : 0.9) * (on && lit ? 1.6 : 1)}
                        opacity={(lit && !on) || q ? 0.14 : fade}
                      />
                    );
                  })}
                </g>
                {order.map((i) => {
                  if (!visible(i)) return null;
                  const n = nodes[i];
                  const p = points[i];
                  const dim = (lit && !lit.has(i)) || (q && !n.label.toLowerCase().includes(q));
                  const depthFade = 1 - t * chartClamp(p.depth + 0.4) * 0.5;
                  const r = sizeOf(i) * p.f * Math.sqrt(cam.zoom);
                  return (
                    <g
                      key={n.id}
                      data-node={i}
                      onPointerEnter={() => setHover(i)}
                      onPointerLeave={() => setHover((h) => (h === i ? null : h))}
                      opacity={dim ? 0.15 : depthFade}
                    >
                      {/* A generous invisible hit area: the dots themselves are a few pixels wide. */}
                      <circle cx={p.x} cy={p.y} r={Math.max(r + 5, 8)} fill="transparent" />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={i === focusNode ? r + 2 : r}
                        fill={colorOf(n)}
                        stroke={i === selected ? "var(--kiln-ink)" : n.hub ? "var(--kiln-inset)" : "none"}
                        strokeWidth={i === selected || n.hub ? 2 : 0}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Hub names stay HTML, so they read at the same size whatever the stage's scale. */}
              {hubs
                // On a narrow stage only the centre and the biggest hubs keep their names; the rest show when lit.
                .filter((i) => visible(i) && (lit ? lit.has(i) : !narrow || i === centre || sizeOf(i) >= 12))
                .map((i) => (
                  <span
                    key={nodes[i].id}
                    aria-hidden
                    className={`pointer-events-none absolute -translate-x-1/2 translate-y-[calc(50%+6px)] whitespace-nowrap rounded-full px-2 py-px text-caption font-medium leading-4 ${
                      i === centre ? "bg-contrast text-on-contrast" : "bg-panel text-ink shadow-hairline"
                    }`}
                    style={pct(points[i])}
                  >
                    {nodes[i].label}
                  </span>
                ))}

              {tipNode !== null && (
                <span aria-hidden className="pointer-events-none absolute z-10" style={pct(points[tipNode])}>
                  <span className="absolute bottom-0 left-0 mb-3 w-max -translate-x-1/2 rounded-control-xs bg-contrast px-2.5 py-1.5 text-caption leading-4 text-on-contrast shadow-floating">
                    <span className="font-medium">{nodes[tipNode].label}</span>
                    {nodes[tipNode].group && <span className="text-[color-mix(in_srgb,var(--kiln-on-contrast)_70%,transparent)]">{` · ${nodes[tipNode].group}`}</span>}
                  </span>
                </span>
              )}
            </div>

            <div className="absolute bottom-3 end-3 flex flex-col gap-1">
              <IconButton aria-label={text.zoomIn} size="sm" variant="outline" shape="square" onClick={() => zoomAt(1.25)}>
                <Plus />
              </IconButton>
              <IconButton aria-label={text.zoomOut} size="sm" variant="outline" shape="square" onClick={() => zoomAt(0.8)}>
                <Minus />
              </IconButton>
              <IconButton aria-label={text.reset} size="sm" variant="outline" shape="square" onClick={() => setCam(LINK_GRAPH_HOME)}>
                <RotateCcw />
              </IconButton>
            </div>
          </div>

          <div aria-hidden className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption leading-4 text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-ink-muted" />
              {say(text.oneNode)}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-px w-4" style={{ background: EDGE }} />
              {text.oneLink}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-[2.5px] w-4 rounded-full" style={{ background: EDGE }} />
              {text.strongLink}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <Input
              label={say(text.search)}
              type="search"
              size="sm"
              leadingIcon={<Search />}
              placeholder={text.placeholder}
              value={query}
              onValueChange={setQuery}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches.length) {
                  e.preventDefault();
                  pick(matches[0]);
                } else if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
              hint={q ? (matches.length ? say(text.pickFirst, { matches: matchesText(matches.length), node: nodes[matches[0]].label }) : say(text.noMatch)) : undefined}
            />
            <span aria-live="polite" className="sr-only">
              {q ? (matches.length ? matchesText(matches.length) : say(text.noMatch)) : ""}
            </span>
          </div>

          {sel && selected !== null && (
            <div className="rounded-nested bg-inset p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-label font-medium leading-5 text-ink">{sel.label}</p>
                  <p className="text-caption leading-4 text-ink-muted">{[sel.group, seriesName(sel)].filter(Boolean).join(" · ")}</p>
                </div>
                <IconButton aria-label={text.clear} size="xs" variant="ghost" className="-me-1 -mt-0.5" onClick={() => setSelected(null)}>
                  <X />
                </IconButton>
              </div>
              <p className="mt-2 text-caption leading-4 text-ink-muted">{connectionsText(neighbours[selected].size)}</p>
              {[...neighbours[selected]].some((i) => nodes[i].hub) && (
                <ul aria-label={text.connectedHubs} className="mt-1.5 flex flex-wrap gap-1">
                  {[...neighbours[selected]]
                    .filter((i) => nodes[i].hub)
                    .map((i) => (
                      <li key={nodes[i].id}>
                        <button type="button" onClick={() => pick(i)} className={`h-7 rounded-full bg-panel px-2.5 text-caption leading-4 text-ink shadow-hairline transition-colors hover:bg-tint ${ring}`}>
                          {nodes[i].label}
                        </button>
                      </li>
                    ))}
                </ul>
              )}
              {sel.href && (
                <a href={sel.href} target="_blank" rel="noreferrer" className={`mt-2.5 inline-flex items-center gap-1 rounded-mini text-caption font-medium leading-4 text-ink hover:underline ${ring}`}>
                  {say(text.open)}
                  <ExternalLink aria-hidden size={12} />
                </a>
              )}
            </div>
          )}

          {groups.length > 0 && (
            <fieldset className="flex min-w-0 flex-col">
              <legend className="mb-2 flex w-full items-center justify-between text-caption leading-4 text-ink-muted">
                {text.filter}
              </legend>
              {hidden.size > 0 && (
                <button type="button" onClick={() => setHidden(new Set())} className={`-mt-1 mb-1.5 self-start rounded-mini text-caption font-medium leading-4 text-ink hover:underline ${ring}`}>
                  {text.showAll}
                </button>
              )}
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 @3xl:grid-cols-1">
                {groups.map(([group, count]) => (
                  <Checkbox
                    key={group}
                    size="sm"
                    checked={!hidden.has(group)}
                    onCheckedChange={(checked) =>
                      setHidden((prev) => {
                        const next = new Set(prev);
                        if (checked) next.delete(group);
                        else next.add(group);
                        return next;
                      })
                    }
                    label={
                      <>
                        {group} <span className="text-ink-muted tabular-nums">{num(count)}</span>
                      </>
                    }
                  />
                ))}
              </div>
            </fieldset>
          )}

          {series.length > 1 && (
            <fieldset className="flex min-w-0 flex-col gap-0.5">
              <legend className="mb-1.5 text-caption leading-4 text-ink-muted">{text.show}</legend>
              {series.map((s, k) => {
                const on = !off.has(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setOff((prev) => {
                        const next = new Set(prev);
                        // One relation always stays on.
                        if (on && series.length - next.size > 1) next.add(s.id);
                        else next.delete(s.id);
                        return next;
                      })
                    }
                    className={`flex h-8 items-center gap-2 rounded-control-xs px-2 text-start text-label leading-5 transition-colors hover:bg-tint ${on ? "text-ink" : "text-ink-muted"} ${ring}`}
                  >
                    <span aria-hidden className={`size-3 shrink-0 rounded-full transition-opacity ${on ? "" : "opacity-30"}`} style={{ background: s.color ?? PALETTE[k % PALETTE.length] }} />
                    {s.label}
                  </button>
                );
              })}
            </fieldset>
          )}

          <p className="text-caption leading-5 text-ink-muted">
            {say(text.help, { drag: view === "3d" ? text.dragOrbit : text.dragPan })}
          </p>
        </div>
      </div>
      <p id={`${uid}-summary`} className="sr-only">
        {summary}
      </p>
      <p id={`${uid}-keys`} className="sr-only">
        {say(text.keys, { how })}
      </p>
      <p aria-live="polite" className="sr-only">
        {sel && selected !== null ? say(text.selected, { node: sel.label, connections: connectionsText(neighbours[selected].size) }) : ""}
      </p>
    </div>
  );
}
