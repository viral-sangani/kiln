/*!
 * Kiln · core · helpers for the sidebars and data components ported from beUI and Panelo UI (Sidebar, AI sidebar,
 * Resource sidebar, Data grid, Task table, Voice note, Attachment upload).
 * The tree moves are ported from beUI (https://github.com/starc007/ui-components),
 * components/agents/ai-sidebar/tree.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is
 * in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: generic over any tree whose nodes have an id and children, with the "can hold children" test
 * passed in; a move onto itself, into its own branch or nowhere returns null; the row window for fixed-height
 * virtual lists and the viewport hook are original Kiln work.
 */
"use client";

// Pure helpers and two small hooks, no styles. Tested in packages/kiln/test/sidebars-data.test.ts.

import { useCallback, useSyncExternalStore } from "react";

/* ---------------------------------------------------------------------------------------------- */
/* Viewport and keys                                                                              */
/* ---------------------------------------------------------------------------------------------- */

const noSubscribe = () => () => {};

/**
 * True while the viewport is narrower than `below` px, e.g. 768 for phones. False on the server, while hydrating and
 * when `below` is false, so the first client render matches the server HTML.
 */
export function useViewportBelow(below: number | false): boolean {
  const query = below === false ? null : `(max-width: ${below - 0.02}px)`;
  const subscribe = useCallback(
    (callback: () => void) => {
      if (!query) return noSubscribe();
      const list = window.matchMedia(query);
      list.addEventListener("change", callback);
      return () => list.removeEventListener("change", callback);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => (query ? window.matchMedia(query).matches : false),
    () => false,
  );
}

/** "⌘" on Apple platforms, else "Ctrl": the modifier a shortcut hint should show. "⌘" on the server. */
export function modifierKeyLabel(): string {
  if (typeof navigator === "undefined") return "⌘";
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘" : "Ctrl";
}

/* ---------------------------------------------------------------------------------------------- */
/* Trees                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

export interface TreeNodeLike<T> {
  id: string;
  children?: T[];
  disabled?: boolean;
}

/** One visible row of a tree: the node, its depth from 0 and its parent's id. */
export interface FlatTreeRow<T> {
  node: T;
  depth: number;
  parentId: string | null;
}

/** Where a moved node lands next to its target: above it, inside it (as its last child) or below it. */
export type TreeDropPosition = "before" | "inside" | "after";

export interface TreeMove {
  /** The node being moved. */
  itemId: string;
  /** The node it lands next to or inside, or null for the end of the top level. */
  targetId: string | null;
  position: TreeDropPosition;
}

/** The rows a reader sees: every top-level node, and the children of each expanded one, depth first. */
export function flattenTree<T extends TreeNodeLike<T>>(items: readonly T[], expanded: ReadonlySet<string>, depth = 0, parentId: string | null = null): FlatTreeRow<T>[] {
  return items.flatMap((node) => {
    const row = { node, depth, parentId };
    if (!node.children?.length || !expanded.has(node.id)) return [row];
    return [row, ...flattenTree(node.children, expanded, depth + 1, node.id)];
  });
}

/** The node with this id anywhere in the tree. */
export function findTreeNode<T extends TreeNodeLike<T>>(items: readonly T[], id: string): T | undefined {
  for (const node of items) {
    if (node.id === id) return node;
    const child = node.children ? findTreeNode(node.children, id) : undefined;
    if (child) return child;
  }
  return undefined;
}

/** True when `id` is the node itself or anywhere in its branch. */
export function treeContains<T extends TreeNodeLike<T>>(node: T, id: string): boolean {
  return node.id === id || node.children?.some((child) => treeContains(child, id)) === true;
}

function removeNode<T extends TreeNodeLike<T>>(items: readonly T[], id: string): { items: T[]; removed?: T } {
  let removed: T | undefined;
  const next: T[] = [];
  for (const node of items) {
    if (node.id === id) {
      removed = node;
      continue;
    }
    if (node.children?.length) {
      const inner = removeNode(node.children, id);
      if (inner.removed) {
        removed = inner.removed;
        next.push({ ...node, children: inner.items });
        continue;
      }
    }
    next.push(node);
  }
  return { items: next, removed };
}

function insertNode<T extends TreeNodeLike<T>>(items: readonly T[], node: T, targetId: string | null, position: TreeDropPosition): T[] {
  if (targetId === null) return [...items, node];
  const next: T[] = [];
  for (const item of items) {
    if (item.id === targetId) {
      if (position === "before") next.push(node, item);
      else if (position === "after") next.push(item, node);
      else next.push({ ...item, children: [...(item.children ?? []), node] });
      continue;
    }
    next.push(item.children?.length ? { ...item, children: insertNode(item.children, node, targetId, position) } : item);
  }
  return next;
}

/**
 * The tree after a move, or null when the move cannot happen: the node is missing or disabled, it would land on itself
 * or inside its own branch, or "inside" names a target that cannot hold children (`canContain`) or is disabled.
 */
export function moveTreeNode<T extends TreeNodeLike<T>>(items: readonly T[], move: TreeMove, canContain: (node: T) => boolean): T[] | null {
  const source = findTreeNode(items, move.itemId);
  if (!source || source.disabled) return null;
  if (move.targetId !== null && treeContains(source, move.targetId)) return null;
  const target = move.targetId !== null ? findTreeNode(items, move.targetId) : undefined;
  if (move.targetId !== null && !target) return null;
  if (move.position === "inside" && (!target || target.disabled || !canContain(target))) return null;
  const { items: rest, removed } = removeNode(items, move.itemId);
  if (!removed) return null;
  return insertNode(rest, removed, move.targetId, move.position);
}

/** The tree with one node's fields changed, e.g. `{ label: "Renamed" }`. Other nodes keep their identity. */
export function updateTreeNode<T extends TreeNodeLike<T>>(items: readonly T[], id: string, patch: Partial<T>): T[] {
  let changed = false;
  const next = items.map((node) => {
    if (node.id === id) {
      changed = true;
      return { ...node, ...patch };
    }
    if (!node.children?.length) return node;
    const children = updateTreeNode(node.children, id, patch);
    if (children === node.children) return node;
    changed = true;
    return { ...node, children };
  });
  return changed ? next : (items as T[]);
}

/* ---------------------------------------------------------------------------------------------- */
/* Lists                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** The rows of a fixed-height virtual list to render, and the blank space to leave above and below them. */
export interface RowWindow {
  /** First row to render, from 0. */
  start: number;
  /** One past the last row to render. */
  end: number;
  /** Px of blank space above the first rendered row. */
  before: number;
  /** Px of blank space below the last rendered row. */
  after: number;
}

/**
 * Which rows of a list of `count` rows, each `rowHeight` px tall, show in a viewport `viewport` px tall scrolled to
 * `scrollTop`, plus `overscan` rows on each side so a fast scroll never shows a gap.
 */
export function rowWindow({ scrollTop, viewport, rowHeight, count, overscan = 8 }: { scrollTop: number; viewport: number; rowHeight: number; count: number; overscan?: number }): RowWindow {
  if (count <= 0 || rowHeight <= 0) return { start: 0, end: 0, before: 0, after: 0 };
  const first = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const visible = Math.ceil(Math.max(viewport, rowHeight) / rowHeight) + 1;
  const start = Math.max(0, Math.min(count - 1, first - overscan));
  const end = Math.min(count, first + visible + overscan);
  return { start, end, before: start * rowHeight, after: (count - end) * rowHeight };
}

/** The list with the item at `from` moved to index `to` (indices in the list as it is now). */
export function moveIndex<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (from < 0 || from >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(next.length, to)), 0, item as T);
  return next;
}

/** "m:ss" for a length in milliseconds, e.g. 75_000 → "1:15". */
export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
