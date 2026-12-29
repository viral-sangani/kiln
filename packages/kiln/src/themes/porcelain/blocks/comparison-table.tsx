/*!
 * Kiln · Porcelain · Comparison table
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/comparison-table/comparison-table.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's Switch and Segmented control; your column is a
 * neutral band instead of an accent one, and its call to action is any node you pass; every pair works controlled or
 * uncontrolled; rows hide and show on a height spring with an instant exit under reduced motion; the phone layout is
 * measured once before paint, so it never flashes the wide table; the heading level is the caller's.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Minus } from "lucide-react";
import { Switch } from "../components/choice/switch.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { contentCellNote, contentCellValue, contentRowDiffers, type ContentCell } from "../../../core/content-blocks.js";
import type { HeadingLevel } from "./parts.js";
import { fillLabel } from "../../../core/controls.js";
import { useMergedRefs } from "../../../core/refs.js";

/** true is included, false is not, "partial" is limited, and text prints as written (a limit, a price). Add a note
 *  under it with `{ value: "partial", note: "Desktop app only" }`. */
export type ComparisonTableValue = ContentCell;

/** One product in the comparison. */
export interface ComparisonTableColumn {
  /** Stable id the rows' `values` use, e.g. "relay". */
  id: string;
  /** e.g. "Relay". */
  name: string;
  /** A short line under the name, e.g. "Free for five people". */
  caption?: string;
  /** Your product: it gets the band and stays on screen in the phone layout. Default the first column. */
  highlight?: boolean;
}

/** One feature, with a value per column. */
export interface ComparisonTableRow {
  /** Stable id, e.g. "sso". */
  id: string;
  /** e.g. "SAML single sign-on". */
  feature: string;
  /** A quieter line under the feature, e.g. "Comments stay with the paragraph they are on". */
  hint?: string;
  /** A value per column id: `{ relay: true, suite: "partial", sheets: false }`. A missing value reads "Not included". */
  values: Record<string, ComparisonTableValue>;
}

/** A titled group of rows, e.g. "Security". */
export interface ComparisonTableSection {
  id: string;
  title: string;
  rows: ComparisonTableRow[];
}

/** Every word the table writes itself, for translation. */
export interface ComparisonTableLabels {
  /** A check, read and in the key: "Included". */
  included: string;
  /** A half mark, read and in the key: "Partial". */
  partial: string;
  /** A dash, read and in the key: "Not included". */
  notIncluded: string;
  /** The switch: "Only differences". */
  onlyDifferences: string;
  /** Names the phone layout's picker: "Compare {name} with". */
  compareWith: string;
  /** Names the scrolling table: "{title}, scrollable". */
  scrollable: string;
  /** Names it there when `title` is not a string: "Comparison". */
  comparison: string;
  /** The hidden first column's name: "Feature". */
  feature: string;
  /** Announced when the switch turns on: "Showing only the rows that differ". */
  showingDifferences: string;
  /** Announced when it turns off: "Showing every row". */
  showingAll: string;
}

const DEFAULT_LABELS: ComparisonTableLabels = {
  included: "Included",
  partial: "Partial",
  notIncluded: "Not included",
  onlyDifferences: "Only differences",
  compareWith: "Compare {name} with",
  scrollable: "{title}, scrollable",
  comparison: "Comparison",
  feature: "Feature",
  showingDifferences: "Showing only the rows that differ",
  showingAll: "Showing every row",
};

export interface ComparisonTableProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The products, in order. Mark yours with `highlight`. */
  columns: ComparisonTableColumn[];
  /** The features, in titled groups. */
  sections: ComparisonTableSection[];
  /** The heading (default "How we compare"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Everything a growing team needs, without the enterprise price." */
  description?: ReactNode;
  /** One action beside the "Only differences" switch, e.g. a "Download as PDF" button. */
  action?: ReactNode;
  /** Level of the heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Hides rows where every shown column holds the same value, when you control it. */
  differencesOnly?: boolean;
  /** Starts with only the differences shown, when uncontrolled (default false). */
  defaultDifferencesOnly?: boolean;
  /** Called when the switch is flipped. */
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** In the phone layout, the competitor shown beside yours, by column id, when you control it, e.g. "suite". */
  compareWith?: string;
  /** The competitor shown at first when uncontrolled (default the first one). */
  defaultCompareWith?: string;
  /** Called with the column id a person picks. */
  onCompareWithChange?: (id: string) => void;
  /** Under your column, e.g. `<Button variant="primary" size="sm">Start free trial</Button>`. */
  columnAction?: ReactNode;
  /** Space above the sticky header, e.g. 64 under a fixed site header (default 0). */
  stickyTop?: number;
  /** Caps the table's height and scrolls it inside the block, the header sticking to its top, e.g. 560. */
  maxHeight?: number | string;
  /** Below this width (px) the table shows your column and one competitor, with a picker (default 640). */
  stackBelow?: number;
  /** Replaces the words the table writes itself, e.g. `{ included: "Enthalten" }`. */
  labels?: Partial<ComparisonTableLabels>;
  className?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
/** Your column's band: a faint ink wash, so it shows on the page and on a panel, in Light and Dark. */
const band = "bg-ink/[0.035]";

function CheckGlyph({ own, size = 22, draw, delay = 0, reduce }: { own: boolean; size?: number; draw?: boolean; delay?: number; reduce?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden className="shrink-0">
      <circle cx="11" cy="11" r="10" className={own ? "fill-contrast" : "fill-ink/10"} />
      <motion.path
        d="M6.6 11.3l3 3 5.9-6.4"
        fill="none"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={own ? "stroke-on-contrast" : "stroke-ink"}
        initial={draw && !reduce ? { pathLength: 0 } : false}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: reduce ? 0 : durations.slow, ease: easings.out, delay: reduce ? 0 : delay }}
      />
    </svg>
  );
}

function PartialGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden className="shrink-0">
      <circle cx="11" cy="11" r="9.25" fill="none" strokeWidth={1.5} className="stroke-ink-muted" />
      <path d="M11 1.75a9.25 9.25 0 0 1 0 18.5z" className="fill-ink-muted" />
    </svg>
  );
}

function Mark({ cell, own, index, reduce, t }: { cell: ComparisonTableValue | undefined; own: boolean; index: number; reduce: boolean; t: ComparisonTableLabels }) {
  const value = contentCellValue(cell);
  const note = contentCellNote(cell);
  const noteLine = note && <span className="max-w-[12ch] text-caption leading-4 text-ink-muted">{note}</span>;
  if (typeof value === "string" && value !== "partial") {
    return (
      <span className="grid justify-items-center gap-0.5">
        <span className={`text-body leading-5 tabular-nums ${own ? "font-medium text-ink" : "text-ink-muted"}`}>{value}</span>
        {noteLine}
      </span>
    );
  }
  return (
    <span className="grid justify-items-center gap-0.5">
      {value === true ? (
        <CheckGlyph own={own} draw delay={own ? 0.06 + Math.min(index, 12) * 0.035 : 0} reduce={reduce} />
      ) : value === "partial" ? (
        <PartialGlyph />
      ) : (
        <Minus aria-hidden size={18} strokeWidth={1.75} className="text-ink-faint" />
      )}
      <span className="sr-only">{value === true ? t.included : value === "partial" ? t.partial : t.notIncluded}</span>
      {noteLine}
    </span>
  );
}

/**
 * A feature comparison of your product against others for a pricing or "why us" page: titled groups of rows with
 * checks, partial marks, dashes and plain values, your column on a soft band, a header that sticks while you scroll,
 * and an "Only differences" switch that folds away the rows where everyone agrees. On a phone it shows your column
 * beside one competitor, with a picker for which.
 */
export function ComparisonTable({
  columns,
  sections,
  title = "How we compare",
  description,
  action,
  headingLevel = 2,
  differencesOnly: differencesProp,
  defaultDifferencesOnly = false,
  onDifferencesOnlyChange,
  compareWith: compareProp,
  defaultCompareWith,
  onCompareWithChange,
  columnAction,
  stickyTop = 0,
  maxHeight,
  stackBelow = 640,
  labels,
  className = "",
  ref,
  ...rest
}: ComparisonTableProps) {
  const id = useId();
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as "h2";
  const root = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const [narrow, setNarrow] = useState(false);
  const [differencesOnly, setDifferencesOnly] = useControllableState(differencesProp, defaultDifferencesOnly, onDifferencesOnlyChange);
  const own = columns.find((c) => c.highlight) ?? columns[0];
  const others = columns.filter((c) => c !== own);
  const [chosen, setCompareWith] = useControllableState(compareProp, () => defaultCompareWith ?? others[0]?.id ?? "", onCompareWithChange);
  const compareWith = others.some((c) => c.id === chosen) ? chosen : others[0]?.id;
  // Announce the switch only once someone has flipped it, so the first render stays quiet.
  const [toggled, setToggled] = useState(false);
  // The header only takes a fill once it is stuck over rows, so at rest it sits on whatever surface holds the block.
  const table = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (table.current && head.current) setStuck(table.current.getBoundingClientRect().top < head.current.getBoundingClientRect().top - 0.5);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    // Capture catches the scrolling of any ancestor, and of the block's own scroller with maxHeight.
    window.addEventListener("scroll", queue, { capture: true, passive: true });
    window.addEventListener("resize", queue);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue, { capture: true });
      window.removeEventListener("resize", queue);
    };
  }, []);

  // The layout follows the block's own width. Measured before paint so a phone never flashes the wide table; a zero
  // width (not laid out yet) keeps the wide one.
  useLayoutEffect(() => {
    const width = root.current?.getBoundingClientRect().width ?? 0;
    if (width > 0) setNarrow(width < stackBelow);
  }, [stackBelow]);
  useEffect(() => {
    const node = root.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setNarrow(entry.contentRect.width < stackBelow);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [stackBelow]);

  if (!own) return null;
  const visible = narrow ? columns.filter((c) => c === own || c.id === compareWith) : columns;
  const visibleIds = visible.map((c) => c.id);
  // In the phone layout the competitor's cells keep one key, so a new pick swaps their content instead of remounting.
  const slot = (c: ComparisonTableColumn) => (c === own ? "own" : narrow ? "other" : c.id);
  const grid = { "--grid": `minmax(0,1.6fr) repeat(${visible.length}, minmax(0,1fr))`, "--sticky-top": `${stickyTop}px` } as CSSProperties;
  const row = "grid grid-cols-[var(--grid)]";
  const rowMotion = {
    initial: { height: 0, opacity: 0 },
    animate: { height: "auto", opacity: 1 },
    exit: { height: 0, opacity: 0, transition: reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.instant } } },
    transition: reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.fast } },
  };
  const scrolls = maxHeight !== undefined;
  let rowIndex = 0;

  return (
    <section ref={rootRefs} aria-labelledby={`${id}-title`} className={`@container w-full min-w-0 text-ink ${className}`} {...rest}>
      <div className="mx-auto grid max-w-[67.5rem] gap-6 px-4 py-12 @[40rem]:gap-8 @[40rem]:px-6 @[40rem]:py-16">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="grid max-w-[35rem] gap-3">
            <Heading id={`${id}-title`} className="text-balance text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink @3xl:text-display @3xl:leading-10">
              {title}
            </Heading>
            {description && <p className="text-pretty text-body-lg leading-6 text-ink-muted">{description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {action}
            <Switch
              checked={differencesOnly}
              onCheckedChange={(next) => {
                setToggled(true);
                setDifferencesOnly(next);
              }}
              label={t.onlyDifferences}
            />
          </div>
        </header>

        {narrow && others.length > 1 && compareWith && (
          <SegmentedControl
            aria-label={fillLabel(t.compareWith, { name: own.name })}
            options={others.map((c) => ({ value: c.id, label: c.name }))}
            value={compareWith}
            onValueChange={setCompareWith}
            shape="pill"
            className="max-w-full self-start overflow-x-auto"
          />
        )}

        <div
          role={scrolls ? "region" : undefined}
          aria-label={scrolls ? fillLabel(t.scrollable, { title: typeof title === "string" ? title : t.comparison }) : undefined}
          tabIndex={scrolls ? 0 : undefined}
          style={scrolls ? { maxHeight, overflowY: "auto" } : undefined}
          className={`relative overscroll-contain [scrollbar-width:thin] ${scrolls ? `rounded-control ${focusRing}` : ""}`}
        >
          <div ref={table} role="table" aria-labelledby={`${id}-title`} style={grid}>
            <div ref={head} role="rowgroup" className={`sticky top-[var(--sticky-top)] z-[3] transition-colors duration-200 ${stuck ? "bg-page/90 kiln-glass-bar backdrop-blur-md" : ""}`}>
              <div role="row" className={`${row} border-b border-line`}>
                <div role="columnheader" className="min-h-[72px] @[40rem]:min-h-[84px]">
                  <span className="sr-only">{t.feature}</span>
                </div>
                {visible.map((c) => (
                  <div
                    key={slot(c)}
                    role="columnheader"
                    className={`relative grid min-h-[72px] items-end justify-items-center overflow-hidden px-2 py-4 text-center @[40rem]:min-h-[84px] ${c === own ? `rounded-t-panel ${band}` : ""}`}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={c.id}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8 }}
                        transition={reduce ? { duration: 0 } : springs.glide}
                        className="grid gap-0.5"
                      >
                        <span className="text-body-lg font-medium leading-6 text-ink">{c.name}</span>
                        {c.caption && <span className="text-caption leading-4 tabular-nums text-ink-muted">{c.caption}</span>}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>

            {sections.map((section) => {
              const rows = differencesOnly ? section.rows.filter((r) => contentRowDiffers(r.values, visibleIds)) : section.rows;
              return (
                <div role="rowgroup" key={section.id}>
                  <AnimatePresence initial={false}>
                    {rows.length > 0 && (
                      <motion.div key="title" role="row" {...rowMotion} className={`${row} overflow-hidden`}>
                        <div role="rowheader" className="pb-2 pe-2 pt-8 text-label font-medium leading-5 text-ink-muted">
                          {section.title}
                        </div>
                        {visible.map((c) => (
                          <div key={slot(c)} role="cell" className={c === own ? band : undefined} />
                        ))}
                      </motion.div>
                    )}
                    {rows.map((r) => {
                      const index = rowIndex++;
                      return (
                        <motion.div key={r.id} role="row" {...rowMotion} className={`group ${row} overflow-hidden`}>
                          <div role="rowheader" className="grid min-h-14 content-center gap-0.5 border-b border-line py-3 pe-3 transition-colors group-hover:bg-ink/[0.02] @[40rem]:pe-4">
                            <span className="text-body font-medium leading-5 text-ink">{r.feature}</span>
                            {r.hint && <span className="text-caption leading-4 text-ink-muted">{r.hint}</span>}
                          </div>
                          {visible.map((c) => (
                            <div
                              key={slot(c)}
                              role="cell"
                              className={`grid place-items-center border-b border-line p-2 text-center transition-colors ${c === own ? `${band} group-hover:bg-ink/[0.06]` : "group-hover:bg-ink/[0.02]"}`}
                            >
                              <AnimatePresence mode="popLayout" initial={false}>
                                <motion.span
                                  key={c.id}
                                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.8 }}
                                  transition={reduce ? { duration: 0 } : springs.snap}
                                  className="grid place-items-center"
                                >
                                  <Mark cell={r.values[c.id]} own={c === own} index={index} reduce={reduce} t={t} />
                                </motion.span>
                              </AnimatePresence>
                            </div>
                          ))}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              );
            })}

            <div role="rowgroup">
              <div role="row" className={row}>
                <div role="cell" className="flex flex-wrap content-start gap-x-4 gap-y-2 pb-5 pe-4 pt-5 text-caption leading-4 text-ink-muted @max-[40rem]:flex-col">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckGlyph own={false} size={16} />
                    {t.included}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <PartialGlyph size={16} />
                    {t.partial}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Minus aria-hidden size={14} strokeWidth={1.75} className="text-ink-faint" />
                    {t.notIncluded}
                  </span>
                </div>
                {visible.map((c) => (
                  <div key={slot(c)} role="cell" className={`grid place-items-center px-1 pb-5 pt-5 ${c === own ? `rounded-b-panel ${band}` : ""}`}>
                    {c === own && columnAction}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {toggled ? (differencesOnly ? t.showingDifferences : t.showingAll) : ""}
        </p>
      </div>
    </section>
  );
}
