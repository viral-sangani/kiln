/*!
 * Kiln · core · flows, ranks, shares, brackets and seat maps
 * Ported from beUI (https://github.com/starc007/ui-components), components/charts/sankey-chart/model.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/bump-chart/model.ts,
 * components/charts/composition-chart/model.ts, components/motion/knockout-bracket.tsx, components/motion/knockout-wheel.tsx
 * and components/motion/flight-seat-map.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the pure layout of each, apart from its component, so they can be tested; a sankey node keeps its
 * place in the cleaned list for its colour; ranks, shares and seats take plain arrays; the wheel sizes its marks to
 * the room each ring has instead of a fixed step; one width hook for the components that lay out to their box.
 */
"use client";

// The pure helpers behind Porcelain's Sankey chart, Bump chart, Composition chart, Status bar, Bracket and Seat map.
// Tested in packages/kiln/test/charts-flow.test.ts.

import { useEffect, useRef, useState, type RefObject } from "react";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Shared                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

/** The width of an element, kept up to date with a ResizeObserver. Reads `fallback` until the first measure. */
export function useFlowWidth<T extends HTMLElement = HTMLDivElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** React keys that stay unique when two entries share a name: the name, then how many came before with it. */
export function flowKeys(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return count ? `${name}\u0000${count}` : name;
  });
}

const keyCache = new WeakMap<readonly string[], string[]>();

/**
 * The React key for entry `i` of `ids`, unique when names repeat. The keys of a list are worked out once and kept for
 * as long as the list is, so a chart with thousands of points stays linear however often it renders.
 */
export function chartKey(ids: readonly string[], i: number): string {
  let keys = keyCache.get(ids);
  if (!keys || keys.length !== ids.length) {
    keys = flowKeys(ids);
    keyCache.set(ids, keys);
  }
  return keys[i];
}

/**
 * Keeps what a finger picked: a touch has no hover to end, so a chart leaves its tooltip up after the finger lifts and
 * clears it on the next press outside `ref`. While `on`, a press anywhere else on the page calls `clear`.
 */
export function useClearOnTapAway(ref: RefObject<Element | null>, on: boolean, clear: () => void) {
  const latest = useRef(clear);
  useEffect(() => {
    latest.current = clear;
  });
  useEffect(() => {
    if (!on || typeof document === "undefined") return;
    const down = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node | null)) latest.current();
    };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [on, ref]);
}

/**
 * A chart's own words with their blanks filled: `chartText("{name}: slices", { name: "Rain" })` is "Rain: slices".
 * A blank with no value stays as it is, so a missing one shows up instead of vanishing.
 */
export function chartText(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

// Average glyph width of the 12 px caption face, for fitting axis labels without measuring them.
const AXIS_CHAR = 6.6;
const AXIS_GAP = 12;

/**
 * Which category labels fit along an axis `length` px long, and how to shorten one that is wider than its slot. Labels
 * get at least `minSlot` px each, more when the longest needs it, and never more than half the axis, so two always show;
 * a label longer than its slot ends in an ellipsis. `stride` is how many categories one label stands for.
 */
export function axisLabels(labels: readonly string[], length: number, minSlot: number) {
  const widest = labels.reduce((w, l) => Math.max(w, String(l).length), 0) * AXIS_CHAR + AXIS_GAP;
  const slot = Math.max(minSlot, Math.min(widest, length / 2));
  const stride = Math.max(1, Math.ceil(labels.length / Math.max(1, Math.floor(length / slot))));
  const chars = Math.max(3, Math.floor((slot - AXIS_GAP) / AXIS_CHAR));
  const fit = (label: string) => (label.length > chars ? `${label.slice(0, chars - 1).trimEnd()}…` : label);
  return { stride, fit };
}

/** Two letters for a name with no picture: "Harbour City" → "HC". Spread, so an emoji or astral letter stays whole. */
export function flowInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = [...words[0]][0] ?? "";
  const last = words.length > 1 ? ([...words[words.length - 1]][0] ?? "") : ([...words[0]][1] ?? "");
  return (first + last).toUpperCase();
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Sankey                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface FlowNode {
  id: string;
  label: string;
  color?: string;
  description?: string;
}

export interface FlowLink {
  id?: string;
  source: string;
  target: string;
  value: number;
}

export interface FlowData {
  nodes: FlowNode[];
  links: (FlowLink & { id: string })[];
  /** Links left out: unknown ends, self links, values that are not positive numbers, repeated ids, loops. */
  dropped: FlowLink[];
}

export interface FlowPlacedNode {
  id: string;
  label: string;
  description?: string;
  color?: string;
  /** The node's place in the cleaned node list, for its default colour. */
  index: number;
  /** The larger of what flows in and what flows out. */
  value: number;
  inValue: number;
  outValue: number;
  /** Column, counted from the sources. Nodes with nothing flowing out sit in the last column. */
  depth: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface FlowPlacedLink {
  id: string;
  source: FlowPlacedNode;
  target: FlowPlacedNode;
  value: number;
  /** Share of the source node's value, 0 to 1. */
  share: number;
  /** The band's thickness. */
  width: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** The band's centre line, a cubic curve: stroke it at `width`. */
  path: string;
}

/** A link's id: its own, or `source:target`. */
export const flowLinkId = (link: FlowLink) => link.id ?? `${link.source}:${link.target}`;

/**
 * Cleans the data once per change, not per resize. Repeated node ids keep the first node. Links to unknown nodes, self
 * links and values that are not positive numbers are dropped. Unnamed links between the same pair add up into one band;
 * a repeated explicit id keeps the first link. A link that would close a loop is dropped: one whose target is still on
 * the depth-first path that reached its source, so the first-listed direction of a loop survives.
 */
export function sankeyClean(nodes: readonly FlowNode[], links: readonly FlowLink[]): FlowData {
  const byId = new Map<string, FlowNode>();
  for (const node of nodes) if (!byId.has(node.id)) byId.set(node.id, node);
  const unique = [...byId.values()];

  const dropped: FlowLink[] = [];
  const merged = new Map<string, FlowLink & { id: string }>();
  for (const link of links) {
    const ok = byId.has(link.source) && byId.has(link.target) && link.source !== link.target && Number.isFinite(link.value) && link.value > 0;
    if (!ok) {
      dropped.push(link);
      continue;
    }
    const id = flowLinkId(link);
    const existing = merged.get(id);
    if (!existing) merged.set(id, { ...link, id });
    else if (link.id === undefined && existing.source === link.source && existing.target === link.target) existing.value += link.value;
    else dropped.push(link);
  }
  const valid = [...merged.values()];

  const outgoing = new Map<string, (FlowLink & { id: string })[]>();
  for (const link of valid) outgoing.set(link.source, [...(outgoing.get(link.source) ?? []), link]);
  const state = new Map<string, "open" | "done">();
  const back = new Set<FlowLink>();
  // Iterative depth-first search, so a very long chain cannot overflow the stack.
  for (const root of unique) {
    if (state.has(root.id)) continue;
    const stack: { id: string; next: number }[] = [{ id: root.id, next: 0 }];
    state.set(root.id, "open");
    while (stack.length) {
      const frame = stack[stack.length - 1];
      const edges = outgoing.get(frame.id) ?? [];
      if (frame.next >= edges.length) {
        state.set(frame.id, "done");
        stack.pop();
        continue;
      }
      const link = edges[frame.next++];
      const seen = state.get(link.target);
      if (seen === "open") back.add(link);
      else if (seen === undefined) {
        state.set(link.target, "open");
        stack.push({ id: link.target, next: 0 });
      }
    }
  }
  return { nodes: unique, links: valid.filter((l) => !back.has(l)), dropped: [...dropped, ...valid.filter((l) => back.has(l))] };
}

/** Relaxation passes; more settles crossings further at a small cost. */
const SANKEY_PASSES = 6;

/**
 * Lays the nodes out in columns by their longest path from a source, with sinks pushed to the last column, sizes them
 * to their value on one scale (the fullest column fills the height), then relaxes each column toward its neighbours to
 * shorten the links. A column keeps the order the nodes were given in, so the same data in a new period moves in place
 * instead of swapping nodes past each other. Nodes come back in reading order: column by column, top to bottom.
 */
export function sankeyLayout(
  data: Pick<FlowData, "nodes" | "links">,
  { width, height, nodeWidth, nodePadding }: { width: number; height: number; nodeWidth: number; nodePadding: number },
): { nodes: FlowPlacedNode[]; links: FlowPlacedLink[]; columns: number; step: number } {
  const { nodes, links: kept } = data;
  const inValue = new Map<string, number>();
  const outValue = new Map<string, number>();
  for (const link of kept) {
    outValue.set(link.source, (outValue.get(link.source) ?? 0) + link.value);
    inValue.set(link.target, (inValue.get(link.target) ?? 0) + link.value);
  }

  // Longest-path depth over the acyclic links, in topological order.
  const indegree = new Map<string, number>();
  for (const link of kept) indegree.set(link.target, (indegree.get(link.target) ?? 0) + 1);
  const depth = new Map<string, number>();
  const queue = nodes.filter((node) => !indegree.get(node.id)).map((node) => node.id);
  for (const id of queue) depth.set(id, 0);
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    for (const link of kept) {
      if (link.source !== id) continue;
      depth.set(link.target, Math.max(depth.get(link.target) ?? 0, (depth.get(id) ?? 0) + 1));
      const left = (indegree.get(link.target) ?? 0) - 1;
      indegree.set(link.target, left);
      if (left === 0) queue.push(link.target);
    }
  }

  const linked = nodes.filter((node) => inValue.has(node.id) || outValue.has(node.id));
  if (!linked.length || width <= 0 || height <= 0) return { nodes: [], links: [], columns: 0, step: 0 };
  const maxDepth = Math.max(0, ...linked.map((node) => depth.get(node.id) ?? 0));
  const columns = maxDepth + 1;
  const step = columns > 1 ? (width - nodeWidth) / (columns - 1) : 0;

  const placed: FlowPlacedNode[] = linked.map((node) => {
    const d = outValue.has(node.id) ? (depth.get(node.id) ?? 0) : maxDepth;
    return {
      id: node.id,
      label: node.label,
      description: node.description,
      color: node.color,
      index: nodes.indexOf(node),
      value: Math.max(inValue.get(node.id) ?? 0, outValue.get(node.id) ?? 0),
      inValue: inValue.get(node.id) ?? 0,
      outValue: outValue.get(node.id) ?? 0,
      depth: d,
      x0: columns > 1 ? d * step : (width - nodeWidth) / 2,
      x1: (columns > 1 ? d * step : (width - nodeWidth) / 2) + nodeWidth,
      y0: 0,
      y1: 0,
    };
  });
  const byId = new Map(placed.map((node) => [node.id, node]));
  const byColumn = Array.from({ length: columns }, (_, d) => placed.filter((node) => node.depth === d));

  // One scale for every column: the fullest column fills the height. Padding shrinks before nodes vanish.
  const padding = Math.min(nodePadding, ...byColumn.map((column) => (column.length > 1 ? (height * 0.5) / (column.length - 1) : nodePadding)));
  const ky = Math.min(
    ...byColumn
      .filter((column) => column.length)
      .map((column) => (height - (column.length - 1) * padding) / column.reduce((sum, node) => sum + node.value, 0)),
  );
  for (const column of byColumn) {
    let y = 0;
    for (const node of column) {
      node.y0 = y;
      node.y1 = y + node.value * ky;
      y = node.y1 + padding;
    }
    // Centre the columns shorter than the fullest one.
    const offset = (height - (y - padding)) / 2;
    for (const node of column) {
      node.y0 += offset;
      node.y1 += offset;
    }
  }

  // Relaxation only moves a node within the room its neighbours leave.
  const resolve = (column: FlowPlacedNode[]) => {
    let y = 0;
    for (const node of column) {
      const dy = y - node.y0;
      if (dy > 0) {
        node.y0 += dy;
        node.y1 += dy;
      }
      y = node.y1 + padding;
    }
    y = height;
    for (let i = column.length - 1; i >= 0; i--) {
      const node = column[i];
      const dy = node.y1 - y;
      if (dy > 0) {
        node.y0 -= dy;
        node.y1 -= dy;
      }
      y = node.y0 - padding;
    }
  };
  const centre = (node: FlowPlacedNode) => (node.y0 + node.y1) / 2;
  const relax = (column: FlowPlacedNode[], alpha: number, side: "source" | "target") => {
    for (const node of column) {
      let weighted = 0;
      let total = 0;
      for (const link of kept) {
        if ((side === "source" ? link.target : link.source) !== node.id) continue;
        const other = byId.get(side === "source" ? link.source : link.target);
        if (!other) continue;
        weighted += centre(other) * link.value;
        total += link.value;
      }
      if (!total) continue;
      const dy = (weighted / total - centre(node)) * alpha;
      node.y0 += dy;
      node.y1 += dy;
    }
    resolve(column);
  };
  for (let i = 0; i < SANKEY_PASSES; i++) {
    const alpha = 0.99 ** i;
    for (let d = 1; d < columns; d++) relax(byColumn[d], alpha, "source");
    for (let d = columns - 2; d >= 0; d--) relax(byColumn[d], alpha, "target");
  }

  // Stack each node's links in the order of the nodes they reach, so bands leave and arrive without crossing at a node.
  const entries = kept.map((link) => ({ link, source: byId.get(link.source)!, target: byId.get(link.target)!, sy: 0, ty: 0 }));
  for (const node of placed) {
    let sy = node.y0;
    for (const entry of entries.filter((e) => e.source === node).sort((a, b) => a.target.y0 - b.target.y0)) {
      entry.sy = sy;
      sy += entry.link.value * ky;
    }
    let ty = node.y0;
    for (const entry of entries.filter((e) => e.target === node).sort((a, b) => a.source.y0 - b.source.y0)) {
      entry.ty = ty;
      ty += entry.link.value * ky;
    }
  }
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const placedLinks: FlowPlacedLink[] = entries.map(({ link, source, target, sy, ty }) => {
    const w = link.value * ky;
    const x0 = source.x1;
    const x1 = target.x0;
    const y0 = sy + w / 2;
    const y1 = ty + w / 2;
    const xm = (x0 + x1) / 2;
    return {
      id: link.id ?? flowLinkId(link),
      source,
      target,
      value: link.value,
      share: source.value ? link.value / source.value : 0,
      width: w,
      x0,
      y0,
      x1,
      y1,
      path: `M${r1(x0)} ${r1(y0)}C${r1(xm)} ${r1(y0)} ${r1(xm)} ${r1(y1)} ${r1(x1)} ${r1(y1)}`,
    };
  });
  return { nodes: byColumn.flat(), links: placedLinks, columns, step };
}

/** The node a navigation key moves to in a laid-out sankey, or undefined at an edge. */
export function sankeyStep(nodes: readonly FlowPlacedNode[], columns: number, at: FlowPlacedNode, key: string): FlowPlacedNode | undefined {
  const column = (d: number) => nodes.filter((node) => node.depth === d);
  const centre = (node: FlowPlacedNode) => (node.y0 + node.y1) / 2;
  if (key === "Home") return nodes[0];
  if (key === "End") return nodes[nodes.length - 1];
  if (key === "ArrowUp" || key === "ArrowDown") {
    const same = column(at.depth);
    return same[same.indexOf(at) + (key === "ArrowUp" ? -1 : 1)];
  }
  if (key === "ArrowLeft" || key === "ArrowRight") {
    // The node nearest in height in the next column that has any, that way.
    const dir = key === "ArrowLeft" ? -1 : 1;
    for (let d = at.depth + dir; d >= 0 && d < columns; d += dir) {
      const best = column(d).reduce<FlowPlacedNode | undefined>(
        (b, node) => (!b || Math.abs(centre(node) - centre(at)) < Math.abs(centre(b) - centre(at)) ? node : b),
        undefined,
      );
      if (best) return best;
    }
  }
  return undefined;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Bump                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------ */

/** One rank per period: whole numbers from 1, anything else a gap. Missing periods at the end are gaps too. */
export function bumpRanks(ranks: readonly (number | null | undefined)[], periods: number): (number | null)[] {
  return Array.from({ length: periods }, (_, i) => {
    const rank = ranks[i];
    return rank != null && Number.isSafeInteger(rank) && rank > 0 ? rank : null;
  });
}

/** A smooth path through the points; a missing point breaks it rather than inventing a rank. */
export function bumpPath(points: readonly ({ x: number; y: number } | null)[]): string {
  let path = "";
  let previous: { x: number; y: number } | null = null;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  for (const point of points) {
    if (!point) {
      previous = null;
      continue;
    }
    if (previous) {
      const middle = (previous.x + point.x) / 2;
      path += `C${r1(middle)} ${r1(previous.y)} ${r1(middle)} ${r1(point.y)} ${r1(point.x)} ${r1(point.y)}`;
    } else path += `M${r1(point.x)} ${r1(point.y)}`;
    previous = point;
  }
  return path;
}

/** Places gained from one rank to the next: positive moved up (toward 1), negative down, null when either is missing. */
export function bumpChange(previous: number | null | undefined, next: number | null | undefined): number | null {
  return previous == null || next == null ? null : previous - next;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Composition                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface CompositionColumn {
  /** Every part has a value of zero or more, and they add up to more than zero. */
  valid: boolean;
  /** The parts' sum, or 0 when the period is not valid. */
  total: number;
  /** Each part's share of the period in percent, in series order; all 0 when not valid. */
  shares: number[];
  /** Where each part starts from the bottom, in percent. */
  offsets: number[];
}

/**
 * Each period's parts as shares of 100%. A period with a missing, negative or non-finite value, or a zero total, is not
 * valid and draws as a gap: a share is never made up. Values are scaled before they are summed, so very large ones
 * cannot overflow.
 */
export function compositionColumns(series: readonly { values: readonly (number | null | undefined)[] }[], periods: number): CompositionColumn[] {
  return Array.from({ length: periods }, (_, p) => {
    const values = series.map((s) => s.values[p]);
    const complete = values.length > 0 && values.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
    const max = complete ? Math.max(0, ...values.map((v) => v as number)) : 0;
    const scaled = max > 0 ? values.reduce<number>((sum, v) => sum + (v as number) / max, 0) : 0;
    const valid = complete && scaled > 0;
    let offset = 0;
    const shares: number[] = [];
    const offsets: number[] = [];
    for (const v of values) {
      const share = valid ? ((v as number) / max / scaled) * 100 : 0;
      offsets.push(offset);
      shares.push(share);
      offset += share;
    }
    return { valid, total: valid ? (values as number[]).reduce((a, b) => a + b, 0) : 0, shares, offsets };
  });
}

/**
 * The area for one part across the periods, as separate shapes for each run of valid periods. `x` is a period's centre,
 * `y` a percentage from the bottom (0) to the top (100). A run of one period gets a column-wide block between
 * `left(i)` and `right(i)` instead of an invisible sliver.
 */
export function compositionArea(
  columns: readonly CompositionColumn[],
  row: number,
  x: (i: number) => number,
  y: (percent: number) => number,
  edges: (i: number) => [number, number],
): string {
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const out: string[] = [];
  let run: number[] = [];
  const flush = () => {
    if (!run.length) return;
    const top = (i: number) => y(columns[i].offsets[row] + columns[i].shares[row]);
    const bottom = (i: number) => y(columns[i].offsets[row]);
    if (run.length === 1) {
      const i = run[0];
      const [l, r] = edges(i);
      out.push(`M${r1(l)} ${r1(bottom(i))}L${r1(l)} ${r1(top(i))}L${r1(r)} ${r1(top(i))}L${r1(r)} ${r1(bottom(i))}Z`);
    } else {
      const upper = run.map((i) => `${r1(x(i))} ${r1(top(i))}`);
      const lower = [...run].reverse().map((i) => `${r1(x(i))} ${r1(bottom(i))}`);
      out.push(`M${upper.join("L")}L${lower.join("L")}Z`);
    }
    run = [];
  };
  columns.forEach((column, i) => {
    if (column.valid) run.push(i);
    else flush();
  });
  flush();
  return out.join("");
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Bracket                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

/** The least a round needs for the layouts: its matches, each with two sides and maybe a winner. */
export interface BracketShape<T> {
  matches: { id: string; winner?: "home" | "away"; home: { team: T | null }; away: { team: T | null } }[];
}

/**
 * Where each match card's centre sits in the rounds layout, per round, when `page` is the leftmost round shown. The
 * shown round stacks at a fixed rhythm (`row` apart, the first at `first`); every later match centres on its two feeders,
 * so pairs line up with their connectors; earlier rounds keep their natural spread around the match they feed, so
 * paging back slides a formed column in. A round with more matches than its feeders allow stacks the extras below.
 */
export function bracketCentres(counts: readonly number[], page: number, row: number, first: number): number[][] {
  const centres: number[][] = counts.map(() => []);
  if (!counts.length || page < 0 || page >= counts.length) return centres;
  centres[page] = Array.from({ length: counts[page] }, (_, i) => first + i * row);
  for (let r = page + 1; r < counts.length; r++) {
    const feeders = centres[r - 1];
    const out: number[] = [];
    for (let k = 0; k < counts[r]; k++) {
      const top = feeders[2 * k];
      if (top == null) out[k] = k > 0 ? out[k - 1] + row : first;
      else out[k] = (top + (feeders[2 * k + 1] ?? top)) / 2;
    }
    centres[r] = out;
  }
  for (let r = page - 1; r >= 0; r--) {
    const half = row / 2 ** (page - r + 1);
    centres[r] = Array.from({ length: counts[r] }, (_, i) => {
      const parent = centres[r + 1][Math.floor(i / 2)] ?? first;
      return parent + (i % 2 === 0 ? -half : half);
    });
  }
  return centres;
}

/** Match ids from the final back to the champion's first win, plus `<firstMatchId>-<side>` for its place on the rim. */
export function bracketChampionPath<T>(rounds: readonly BracketShape<T>[]): Set<string> {
  const path = new Set<string>();
  let index = 0;
  for (let r = rounds.length - 1; r >= 0; r--) {
    const match = rounds[r].matches[index];
    if (!match?.winner) return path;
    path.add(match.id);
    if (r === 0) path.add(`${match.id}-${match.winner}`);
    index = 2 * index + (match.winner === "home" ? 0 : 1);
  }
  return path;
}

export interface BracketWheelNode<T> {
  id: string;
  parentId: string | null;
  /** 0 is the hub (the final); the rim is `rounds.length`. */
  depth: number;
  /** Position around the wheel, in degrees; orders arrow-key movement round a ring. */
  angle: number;
  x: number;
  y: number;
  r: number;
  /** The team shown: a match's winner, or a first-round side's team on the rim. */
  team: T | null;
  /** The round index of the match this node stands for, or null for a team on the rim. */
  round: number | null;
  /** The match this node stands for: its own match, or for a rim team the first-round match it played. */
  match: BracketShape<T>["matches"][number];
  /** On the rim: which side of its match the team played. */
  side: "home" | "away" | null;
}

/**
 * The radial layout: the final at the hub, each round one ring further out, and the first round's teams on the rim.
 * Each parent's wedge is split between its two feeders, which pull slightly toward it to open a lane between subtrees.
 * Marks get as large as their ring allows, capped by the hub, so a small draw reads as clearly as a big one.
 */
export function bracketWheel<T>(rounds: readonly BracketShape<T>[], size: number) {
  const centre = size / 2;
  const outer = size * 0.42;
  const hub = size * 0.045;
  const layers = rounds.length;
  const q = (v: number) => Math.round(v * 1000) / 1000;
  const polar = (radius: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: q(centre + radius * Math.cos(rad)), y: q(centre + radius * Math.sin(rad)) };
  };
  const pt = (radius: number, deg: number) => {
    const { x, y } = polar(radius, deg);
    return `${x} ${y}`;
  };
  const ringR = (depth: number) => (layers ? (depth / layers) * outer : 0);
  const spacing = layers ? outer / layers : outer;
  // A mark fills 80% of its share of the ring's circumference, but never more than a third of the gap between rings.
  const markR = (depth: number) => q(Math.min(hub * 0.78, spacing * 0.36, ((Math.PI * ringR(depth)) / 2 ** depth) * 0.8));

  const nodes: BracketWheelNode<T>[] = [];
  const links: { id: string; d: string; depth: number }[] = [];
  const final = rounds[layers - 1]?.matches[0];
  if (!final) return { nodes, links, champion: null as T | null, centre, outer, hub };
  const champion = final.winner ? final[final.winner].team : null;
  nodes.push({ id: final.id, parentId: null, depth: 0, angle: 90, x: centre, y: centre, r: hub, team: champion, round: layers - 1, match: final, side: null });

  const walk = (match: BracketShape<T>["matches"][number], roundIndex: number, index: number, parent: BracketWheelNode<T>, angle: number, wedge: number) => {
    const depth = parent.depth + 1;
    const radius = ringR(depth);
    const r = markR(depth);
    const offset = (wedge / 4) * (parent.depth === 0 ? 1 : 0.9);
    const angles = [angle - offset, angle + offset];
    const sides = ["home", "away"] as const;
    const children = angles.map((childAngle, s) => {
      const { x, y } = polar(radius, childAngle);
      const feeder = roundIndex > 0 ? rounds[roundIndex - 1].matches[2 * index + s] : undefined;
      const node: BracketWheelNode<T> = feeder
        ? { id: feeder.id, parentId: parent.id, depth, angle: childAngle, x, y, r, team: feeder.winner ? feeder[feeder.winner].team : null, round: roundIndex - 1, match: feeder, side: null }
        : { id: `${match.id}-${sides[s]}`, parentId: parent.id, depth, angle: childAngle, x, y, r, team: match[sides[s]].team, round: null, match, side: sides[s] };
      nodes.push(node);
      return { node, angle: childAngle, feeder };
    });
    if (parent.depth === 0) {
      for (const child of children) links.push({ id: `${parent.id}-${child.node.id}`, d: `M${pt(radius, child.angle)}L${centre} ${centre}`, depth });
    } else {
      const mid = q((ringR(parent.depth) + radius) / 2);
      links.push({ id: `${parent.id}-arc`, d: `M${pt(radius, angles[0])}L${pt(mid, angles[0])}A${mid} ${mid} 0 0 1 ${pt(mid, angles[1])}L${pt(radius, angles[1])}`, depth });
      links.push({ id: `${parent.id}-stem`, d: `M${pt(mid, angle)}L${pt(ringR(parent.depth), angle)}`, depth });
    }
    children.forEach((child, s) => {
      if (child.feeder) walk(child.feeder, roundIndex - 1, 2 * index + s, child.node, child.angle, wedge / 2);
    });
  };
  walk(final, layers - 1, 0, nodes[0], 90, 360);
  return { nodes, links, champion, centre, outer, hub };
}

/** The node an arrow key moves to on the wheel: up toward the hub, down out to the first feeder, left and right round the ring. */
export function bracketWheelStep<T>(nodes: readonly BracketWheelNode<T>[], at: BracketWheelNode<T>, key: string): BracketWheelNode<T> | undefined {
  if (key === "ArrowUp") return nodes.find((n) => n.id === at.parentId);
  if (key === "ArrowDown") return nodes.find((n) => n.parentId === at.id);
  if (key === "Home") return nodes[0];
  if (key === "End") return nodes.filter((n) => n.depth === at.depth).sort((a, b) => a.angle - b.angle).at(-1);
  if (key !== "ArrowLeft" && key !== "ArrowRight") return undefined;
  const ring = nodes.filter((n) => n.depth === at.depth).sort((a, b) => a.angle - b.angle);
  if (ring.length < 2) return undefined;
  const i = ring.indexOf(at);
  return ring[(i + (key === "ArrowRight" ? 1 : -1) + ring.length) % ring.length];
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Seat map                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------ */

export type SeatKind = "standard" | "extra-legroom" | "premium";

export interface SeatCabinLayout {
  columns: string[];
  sections: { from: number; to: number; type?: SeatKind; price?: number }[];
  exitRows?: number[];
  skipRows?: number[];
}

export interface SeatCabinSeat {
  id: string;
  row: number;
  letter: string;
  rowIndex: number;
  /** The seat's place among the seats of its row, aisles left out. */
  col: number;
  type: SeatKind;
  price: number;
  position: "window" | "middle" | "aisle";
}

export interface SeatCabinRow {
  row: number;
  type: SeatKind;
  exit: boolean;
  /** The first row of a section after the first: drawn with more room in front of it. */
  sectionStart: boolean;
  /** One entry per column; null for an aisle. */
  seats: (SeatCabinSeat | null)[];
}

/** The rows and seats a cabin layout describes, front to back, skipping the rows the airline skips. */
export function seatCabin(layout: SeatCabinLayout) {
  const { columns } = layout;
  const skip = new Set(layout.skipRows);
  const exits = new Set(layout.exitRows);
  const seatCols = columns.flatMap((c, i) => (c ? [i] : []));
  const first = seatCols[0];
  const last = seatCols[seatCols.length - 1];
  const rows: SeatCabinRow[] = [];
  const seats = new Map<string, SeatCabinSeat>();
  for (const section of layout.sections) {
    const type = section.type ?? "standard";
    for (let n = section.from; n <= section.to; n++) {
      if (skip.has(n) || rows.some((r) => r.row === n)) continue;
      const rowIndex = rows.length;
      const cells = columns.map((letter, i) => {
        if (!letter) return null;
        const position: SeatCabinSeat["position"] = i === first || i === last ? "window" : columns[i - 1] === "" || columns[i + 1] === "" ? "aisle" : "middle";
        const seat: SeatCabinSeat = { id: `${n}${letter}`, row: n, letter, rowIndex, col: seatCols.indexOf(i), type, price: section.price ?? 0, position };
        seats.set(seat.id, seat);
        return seat;
      });
      rows.push({ row: n, type, exit: exits.has(n), sectionStart: n === section.from && rowIndex > 0, seats: cells });
    }
  }
  const grid = rows.map((r) => r.seats.filter((s): s is SeatCabinSeat => s !== null));
  return { rows, seats, grid };
}

/** The seat a navigation key lands on from `at`, or undefined at an edge. Up and down keep the letter, else the nearest column. */
export function seatStep(grid: readonly SeatCabinSeat[][], at: SeatCabinSeat, key: string, ctrlKey = false): SeatCabinSeat | undefined {
  const row = grid[at.rowIndex];
  const sameColumn = (r: SeatCabinSeat[] | undefined) =>
    r?.find((s) => s.letter === at.letter) ??
    r?.reduce<SeatCabinSeat | undefined>((best, s) => (!best || Math.abs(s.col - at.col) < Math.abs(best.col - at.col) ? s : best), undefined);
  switch (key) {
    case "ArrowLeft":
      return row[row.indexOf(at) - 1];
    case "ArrowRight":
      return row[row.indexOf(at) + 1];
    case "ArrowUp":
      return sameColumn(grid[at.rowIndex - 1]);
    case "ArrowDown":
      return sameColumn(grid[at.rowIndex + 1]);
    case "Home":
      return ctrlKey ? grid[0]?.[0] : row[0];
    case "End":
      return ctrlKey ? grid[grid.length - 1]?.at(-1) : row.at(-1);
    case "PageUp":
      return at.rowIndex === 0 ? undefined : sameColumn(grid[Math.max(at.rowIndex - 5, 0)]);
    case "PageDown":
      return at.rowIndex === grid.length - 1 ? undefined : sameColumn(grid[Math.min(at.rowIndex + 5, grid.length - 1)]);
    default:
      return undefined;
  }
}
