/*!
 * Kiln · core · helpers for the record and profile blocks ported from Panelo UI (company record, contact record,
 * designer profile).
 * The grouping and panel-layout helpers are ported from Panelo UI (https://github.com/raycanvas-ai/paneloui),
 * components/panelo/blocks/dashboard-pages/seventeen/data.ts and profile-pages/three/index.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: typed for any record, pure functions shared by the blocks, and a clipboard helper with a fallback.
 */
"use client";

import { Fragment, createElement, useEffect, useState, type ReactNode } from "react";

// Tested in packages/kiln/test/crm-pages.test.ts.

/** "1 item", "3 items"; `other` defaults to `one` + "s". */
export function crmPlural(count: number, one: string, other = `${one}s`, locale = "en-US"): string {
  return `${count.toLocaleString(locale)} ${count === 1 ? one : other}`;
}

/**
 * Fills `{name}` slots in a sentence template with nodes, for a sentence that holds chips or links:
 * crmFillNodes("{actor} added a note", { actor: <Actor /> }). The text between the slots keeps its spaces (a flex row
 * drops them at its items' edges anyway), and a slot without a node stays as written.
 */
export function crmFillNodes(template: string, nodes: Record<string, ReactNode>): ReactNode {
  const parts = template.split(/(\{\w+\})/).flatMap((part): ReactNode[] => {
    const slot = /^\{(\w+)\}$/.exec(part);
    if (slot && slot[1]! in nodes) return [nodes[slot[1]!]];
    return part ? [part] : [];
  });
  return createElement(Fragment, null, ...parts);
}

/** A group of records under one label, such as "Upcoming" or "Last week". */
export interface CrmGroup<T> {
  id: string;
  items: T[];
}

/** Keeps the items whose `kind` is in `kinds`, and drops the groups left empty. Groups and items keep their order. */
export function crmFilterGroups<T extends { kind: string }, G extends CrmGroup<T>>(groups: readonly G[], kinds: readonly string[]): G[] {
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => kinds.includes(i.kind)) })).filter((g) => g.items.length > 0);
}

/** How many items across the groups have a `kind` in `kinds`. */
export function crmCountKinds<T extends { kind: string }>(groups: readonly CrmGroup<T>[], kinds: readonly string[]): number {
  return groups.reduce((n, g) => n + g.items.filter((i) => kinds.includes(i.kind)).length, 0);
}

/** Panels laid out in named columns, each an ordered list of panel ids, e.g. `{ start: ["contact", "about"], end: ["company"] }`. */
export type CrmColumns<C extends string = string, P extends string = string> = Record<C, P[]>;

/**
 * Moves panel `id` to position `index` of `column` (counted without the panel itself), taking it out of whichever
 * column held it. The index is clamped to the column. Returns a new layout; the input is left alone.
 */
export function crmMovePanel<C extends string, P extends string>(layout: CrmColumns<C, P>, id: P, column: C, index: number): CrmColumns<C, P> {
  const next = Object.fromEntries(Object.entries(layout).map(([c, ids]) => [c, (ids as P[]).filter((p) => p !== id)])) as CrmColumns<C, P>;
  const target = next[column] ?? [];
  const at = Math.max(0, Math.min(Math.round(index), target.length));
  next[column] = [...target.slice(0, at), id, ...target.slice(at)];
  return next;
}

/** Where a panel sits: its column and its position in it, or null when no column holds it. */
export function crmFindPanel<C extends string, P extends string>(layout: CrmColumns<C, P>, id: P): { column: C; index: number } | null {
  for (const [column, ids] of Object.entries(layout) as [C, P[]][]) {
    const index = ids.indexOf(id);
    if (index >= 0) return { column, index };
  }
  return null;
}

/** Text cut at the last whole word before `limit`, or null when it already fits. */
export function crmTruncate(text: string, limit: number): string | null {
  if (text.length <= limit) return null;
  const space = text.lastIndexOf(" ", limit);
  return text.slice(0, space > 0 ? space : limit).replace(/[\s,;:.]+$/, "");
}

/** A link that may be relative, made absolute against the page (or `base`) for the clipboard or a share sheet. */
export function crmAbsoluteUrl(href: string, base?: string): string {
  try {
    return new URL(href, base ?? (typeof location === "undefined" ? undefined : location.href)).href;
  } catch {
    return href;
  }
}

/**
 * Puts `text` on the clipboard. Resolves true when it got there: the async Clipboard API first, then a hidden
 * textarea and `execCommand("copy")` where that API is missing or refuses (an insecure origin, an old browser).
 */
export async function crmCopy(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea.
  }
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

/** A message for a block's live region and its visible chip. `n` changes with every message, repeats included. */
export interface CrmNotice {
  text: string;
  ok: boolean;
  n: number;
}

/**
 * One message at a time for a block's polite live region and a chip that shows it for `ms`. `liveText` alternates a
 * no-break space at its end, so saying the same thing twice is still announced; the live region keeps the last text.
 */
export function useCrmNotice(ms = 2400) {
  const [notice, setNotice] = useState<CrmNotice | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!notice) return;
    setShown(true);
    const t = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(t);
  }, [notice, ms]);
  const say = (text: string, ok = true) => setNotice((prev) => ({ text, ok, n: (prev?.n ?? 0) + 1 }));
  const liveText = notice ? `${notice.text}${notice.n % 2 ? "" : "\u00a0"}` : "";
  return { notice, shown, say, liveText };
}
