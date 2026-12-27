/*!
 * Kiln · Porcelain · Masonry
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/infinite-masonry.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Kiln has no virtualizer, so every loaded card renders and is placed by its measured height in the
 * shortest column (src/core/media.ts), and a sentinel near the end asks for more instead of the virtual range; the
 * cards form a WAI-ARIA feed (articles with their position, Page Up and Page Down between them); the error and end
 * notes sit under the columns; Kiln's Skeleton, Empty state and Button, motion tokens and reduced-motion hook; English
 * copy without the message catalogue.
 */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { masonryColumns, masonryLayout, useElementSize } from "../../../../core/media.js";
import { Button } from "../actions/button.js";
import { EmptyState } from "../feedback/empty-state.js";
import { Skeleton } from "../feedback/skeleton.js";

export type MasonryKey = string | number;

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onLoad">;

/** Every word Masonry writes itself. */
export interface MasonryLabels {
  /** "Nothing here yet": the empty state's title. */
  emptyTitle: string;
  /** "New cards will show up here as they're added.": the empty state's description. */
  emptyDescription: string;
  /** "Couldn't load more": the error note, also announced. */
  loadFailed: string;
  /** "Try again": the error note's button. */
  retry: string;
  /** "Loading more": announced while a page loads. */
  loadingMore: string;
}

const DEFAULT_LABELS: MasonryLabels = {
  emptyTitle: "Nothing here yet",
  emptyDescription: "New cards will show up here as they're added.",
  loadFailed: "Couldn't load more",
  retry: "Try again",
  loadingMore: "Loading more",
};

export interface MasonryProps<T> extends NativeDiv {
  /** The cards loaded so far, in feed order. */
  items: readonly T[];
  /** A stable, unique key for a card, e.g. `(item) => item.id`. */
  getItemKey: (item: T, index: number) => MasonryKey;
  /** Renders one card. Give it a heading, so the feed can name the article after it. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Names each card's article, e.g. `(item) => item.title`. Without it the article is named by its content. */
  getItemLabel?: (item: T, index: number) => string;
  /** Asks for the next page as the reader nears the end. Return a promise to hold further requests until it settles. */
  onLoadMore?: () => void | Promise<void>;
  /** Whether more cards can load. False shows `end` under the last card. */
  hasMore?: boolean;
  /** Shows placeholder cards at the end while the next page loads. */
  loading?: boolean;
  /** Shown in a note under the cards when a page fails, e.g. "The server timed out." Pauses loading while set. */
  error?: ReactNode;
  /** Called by the error note's Try again button, which shows only when this is set. */
  onRetry?: () => void;
  /** Renders a placeholder card while the next page loads. Defaults to Skeleton lines in a panel. */
  renderLoadingItem?: (index: number) => ReactNode;
  /** Shown when there are no cards and nothing more to load. Defaults to an Empty state. */
  empty?: ReactNode;
  /** Shown under the last card once `hasMore` is false, e.g. "You're all caught up". */
  end?: ReactNode;
  /** The narrowest a column may get, in px, before one is dropped. */
  minColumnWidth?: number;
  /** The most columns at any width. */
  maxColumns?: number;
  /** Space between cards, in px. */
  gap?: number;
  /** How far before the end, in px, the next page is asked for. */
  prefetch?: number;
  /** Fades and lifts in cards added after the first render. Off with reduced motion. */
  animateItems?: boolean;
  /** Names the feed, e.g. "Inspiration board". */
  label?: string;
  /** Every word the feed writes itself, e.g. `{ retry: "Réessayer", loadingMore: "Chargement" }`. */
  labels?: Partial<MasonryLabels>;
  /** The scrolling <div>. Give it a height, e.g. `className="h-[32rem]"`, to scroll inside it; without one the page scrolls. */
  ref?: Ref<HTMLDivElement>;
}

/** A card's height before it is measured, in px. */
const ESTIMATE = 240;

/**
 * A feed of cards in columns, each card dropping into the shortest column, that asks for more as the reader nears the
 * end. Shows placeholder cards while a page loads, a note with Try again when one fails, and an empty state.
 */
export function Masonry<T>({
  items,
  getItemKey,
  renderItem,
  getItemLabel,
  onLoadMore,
  hasMore = false,
  loading = false,
  error,
  onRetry,
  renderLoadingItem,
  empty,
  end,
  minColumnWidth = 208,
  maxColumns = 4,
  gap = 12,
  prefetch = 480,
  animateItems = true,
  label = "Feed",
  labels,
  className = "",
  ref,
  ...rest
}: MasonryProps<T>) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(contentRef);
  const columns = masonryColumns(width, minColumnWidth, maxColumns, gap);
  const columnWidth = width > 0 ? (width - gap * (columns - 1)) / columns : 0;
  const hasError = error !== undefined && error !== null && error !== false;
  const tail = loading && !hasError ? columns : 0;
  const keys = items.map((item, index) => String(getItemKey(item, index)));
  const allKeys = [...keys, ...Array.from({ length: tail }, (_, i) => `\u0000tail-${i}`)];

  // Heights are measured after each card renders; a card not yet measured counts as ESTIMATE.
  const heights = useRef(new Map<string, number>());
  const [, setMeasured] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    observer.current = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const key = (entry.target as HTMLElement).dataset.masonryKey;
        if (!key) continue;
        const height = (entry.target as HTMLElement).offsetHeight;
        if (heights.current.get(key) !== height) {
          heights.current.set(key, height);
          changed = true;
        }
      }
      if (changed) setMeasured((n) => n + 1);
    });
    for (const node of nodes.current.values()) observer.current.observe(node);
    return () => observer.current?.disconnect();
  }, []);
  // One ref callback per key, kept, so a render doesn't unobserve and observe every card again.
  const refs = useRef(new Map<string, (node: HTMLElement | null) => void>());
  const measure = useCallback((key: string) => {
    const known = refs.current.get(key);
    if (known) return known;
    const callback = (node: HTMLElement | null) => {
      const was = nodes.current.get(key);
      if (was && was !== node) observer.current?.unobserve(was);
      if (!node) {
        nodes.current.delete(key);
        refs.current.delete(key);
        heights.current.delete(key);
        return;
      }
      nodes.current.set(key, node);
      if (!heights.current.has(key) && node.offsetHeight) heights.current.set(key, node.offsetHeight);
      observer.current?.observe(node);
    };
    refs.current.set(key, callback);
    return callback;
  }, []);
  // Placed only once the width is known; before that (on the server, in tests) the cards stack in CSS columns.
  const placed = width > 0;
  const layout = masonryLayout(
    allKeys.map((key) => heights.current.get(key) ?? ESTIMATE),
    columns,
    columnWidth,
    gap,
  );

  // Cards present at the first render, and cards already revealed, never animate in.
  const revealed = useRef<Set<string> | null>(null);
  if (revealed.current === null) revealed.current = new Set(keys);
  useEffect(() => {
    for (const key of keys) revealed.current!.add(key);
  });

  // Asks for the next page when the sentinel, `prefetch` px above the end, is on screen: inside the scroller when it
  // scrolls, and inside the window when the page does.
  const pending = useRef(false);
  const latestLoad = useRef(onLoadMore);
  latestLoad.current = onLoadMore;
  const canLoad = hasMore && !loading && !hasError && Boolean(onLoadMore);
  const check = useCallback(() => {
    const sentinel = sentinelRef.current;
    const scroller = scrollRef.current;
    if (!canLoad || pending.current || !sentinel || !scroller) return;
    const at = sentinel.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    const bottom = Math.min(box.bottom, window.innerHeight);
    if (at.top > bottom || (at.top === 0 && at.bottom === 0 && box.height === 0)) return;
    pending.current = true;
    void Promise.resolve(latestLoad.current?.()).finally(() => {
      pending.current = false;
    });
  }, [canLoad]);
  useEffect(() => {
    if (!loading) pending.current = false;
  }, [loading]);
  // After every page (and on mount): a short feed that doesn't fill the screen keeps asking.
  useEffect(() => {
    check();
  }, [check, items.length, layout.height]);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) check();
    });
    io.observe(sentinel);
    return () => io.disconnect();
  }, [check]);

  const setScroller = useCallback(
    (node: HTMLDivElement | null) => {
      scrollRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // The feed pattern: Page Down and Page Up move between articles.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "PageDown" && e.key !== "PageUp") return;
    const articles = Array.from(contentRef.current?.querySelectorAll<HTMLElement>(":scope > [data-masonry-key] > article") ?? []);
    const current = articles.findIndex((article) => article.contains(document.activeElement));
    if (current < 0) return;
    const next = articles[current + (e.key === "PageDown" ? 1 : -1)];
    e.preventDefault();
    next?.focus();
  };

  const isEmpty = items.length === 0 && !hasMore && !loading && !hasError;
  const setSize = hasMore ? -1 : items.length;

  return (
    <div
      {...rest}
      ref={setScroller}
      className={`w-full overflow-y-auto overscroll-contain rounded-panel-lg border border-line-soft bg-inset p-3 [overflow-anchor:none] ${className}`}
    >
      {isEmpty ? (
        (empty ?? <EmptyState title={text.emptyTitle} description={text.emptyDescription} size="sm" headingAs="h3" />)
      ) : (
        <>
          <div
            ref={contentRef}
            role="feed"
            aria-label={label}
            aria-busy={loading || undefined}
            onKeyDown={onKeyDown}
            className={placed ? "relative w-full" : "w-full columns-[13rem] gap-3 [&>*]:mb-3 [&>*]:break-inside-avoid"}
            style={placed ? { height: layout.height } : undefined}
          >
            {allKeys.map((key, index) => {
              const slot = layout.slots[index]!;
              const isTail = index >= items.length;
              const style = placed ? { width: columnWidth, transform: `translate3d(${slot.x}px, ${slot.y}px, 0)` } : undefined;
              if (isTail) {
                return (
                  <div key={key} ref={measure(key)} data-masonry-tail="" aria-hidden className={placed ? "absolute left-0 top-0" : ""} style={style}>
                    {renderLoadingItem ? renderLoadingItem(index - items.length) : <MasonryLoadingCard index={index - items.length} />}
                  </div>
                );
              }
              const item = items[index]!;
              const reveal = animateItems && !reduce && !revealed.current!.has(key);
              const delay = Math.min(slot.lane, 3) * 0.04;
              return (
                <div key={key} ref={measure(key)} data-masonry-key={key} className={placed ? "absolute left-0 top-0" : ""} style={style}>
                  <motion.article
                    tabIndex={0}
                    aria-posinset={index + 1}
                    aria-setsize={setSize}
                    aria-label={getItemLabel?.(item, index)}
                    initial={reveal ? { opacity: 0, y: 12 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ y: { ...springs.glide, delay }, opacity: { duration: durations.base, ease: easings.out, delay } }}
                    className="rounded-panel outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-inset"
                  >
                    {renderItem(item, index)}
                  </motion.article>
                </div>
              );
            })}
            <div
              ref={sentinelRef}
              aria-hidden
              className={placed ? "pointer-events-none absolute inset-x-0 h-px" : "h-px"}
              style={placed ? { top: Math.max(0, layout.height - prefetch) } : undefined}
            />
          </div>
          {hasError && (
            <div className="mt-3 flex flex-col items-start gap-2 rounded-panel bg-critical-wash p-4 text-critical-ink">
              <p className="flex items-center gap-2 text-body font-medium">
                <AlertCircle aria-hidden className="size-4" strokeWidth={1.75} />
                {text.loadFailed}
              </p>
              <div className="text-caption leading-5">{error}</div>
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry} className="mt-1">
                  {text.retry}
                </Button>
              )}
            </div>
          )}
          {!hasMore && items.length > 0 && end && <div className="py-4 text-center text-caption text-ink-muted">{end}</div>}
        </>
      )}
      <span className="sr-only" aria-live="polite">
        {loading ? text.loadingMore : hasError ? text.loadFailed : ""}
      </span>
    </div>
  );
}

/** The default placeholder card: a panel of Skeleton lines, a little taller or shorter by its place. */
function MasonryLoadingCard({ index }: { index: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-panel border border-line-soft bg-panel p-3 dark:bg-float" style={{ minHeight: 144 + (index % 3) * 36 }}>
      <Skeleton shape="block" height={72 + (index % 3) * 28} />
      <Skeleton width="66%" />
      <Skeleton width="90%" />
    </div>
  );
}
