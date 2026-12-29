/*!
 * Kiln · Porcelain · Pagination
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/navigation/pagination.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: below 21rem only the ends and the current page show (reflow fix at 320 px).
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { isRtl, logicalKey } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type PaginationVariant = "default" | "compact";

export interface PaginationProps extends Omit<ComponentProps<"nav">, "children" | "aria-label" | "ref"> {
  /** Number of items across all pages, e.g. 312. */
  total: number;
  /** 1-based current page. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** Choices for “Rows per page”. Pass an empty array to hide the select. */
  pageSizes?: number[];
  /** Pages shown on each side of the current one before an ellipsis. 1 keeps the pager at about 300 px; in a narrower container only the ends and the current page show. */
  siblings?: number;
  /** Default: rows per page, the range and numbered pages. Compact: ‹ Page 2 of 16 ›. */
  variant?: PaginationVariant;
  /** Show “21–40 of 312”. */
  showRange?: boolean;
  /** Noun after the total, e.g. "invoices" → “21–40 of 312 invoices”. */
  itemLabel?: string;
  /** BCP 47 locale for every number shown or spoken, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  disabled?: boolean;
  /** Accessible name of the nav landmark. */
  "aria-label"?: string;
  /** The words it writes itself, e.g. { rowsPerPage: "Lignes par page" }. Numbers come in already formatted. */
  labels?: Partial<PaginationLabels>;
  /** The root: the nav in the compact variant, else the wrapper around the size select, range and nav. Other native props go there too. */
  ref?: Ref<HTMLElement>;
}

/** The words Pagination writes itself. */
export interface PaginationLabels {
  /** Beside and names the page size select. */
  rowsPerPage: string;
  /** Names the arrow back. */
  previous: string;
  /** Names the arrow forward. */
  next: string;
  /** Names a page button, e.g. (n) => `Page ${n}`. */
  page: (n: string) => string;
  /** Names an ellipsis that jumps over hidden pages, e.g. (n) => `Jump to page ${n}`. */
  jumpTo: (n: string) => string;
  /** The word before the page number in the compact pager, e.g. "Page". */
  pageWord: string;
  /** The word between a range or page and the total, e.g. "of". */
  of: string;
  /** Read out after a move, e.g. (page, count) => `Page ${page} of ${count}`. */
  pageOf: (page: string, count: string) => string;
}

const LABELS: PaginationLabels = {
  rowsPerPage: "Rows per page",
  previous: "Previous page",
  next: "Next page",
  page: (n) => `Page ${n}`,
  jumpTo: (n) => `Jump to page ${n}`,
  pageWord: "Page",
  of: "of",
  pageOf: (page, count) => `Page ${page} of ${count}`,
};

const spring = springs.snap;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

type Slot = number | { gap: "start" | "end"; to: number };

/** 1 … 4 5 6 … 16: the ends, the current page with its siblings, and an ellipsis that jumps over the hidden pages. */
function pageSlots(page: number, count: number, siblings: number): Slot[] {
  const size = siblings * 2 + 5; // ends + siblings + current + two gaps
  if (count <= size) return Array.from({ length: count }, (_, i) => i + 1);
  const left = Math.max(page - siblings, 3);
  const right = Math.min(page + siblings, count - 2);
  const startNear = page - siblings <= 3;
  const endNear = page + siblings >= count - 2;
  const span = siblings * 2 + 3;
  if (startNear) return [...Array.from({ length: span }, (_, i) => i + 1), { gap: "end", to: Math.min(span + siblings + 1, count - 1) }, count];
  if (endNear) return [1, { gap: "start", to: Math.max(count - span - siblings, 2) }, ...Array.from({ length: span }, (_, i) => count - span + i + 1)];
  const middle = Array.from({ length: right - left + 1 }, (_, i) => left + i);
  return [1, { gap: "start", to: Math.max(page - siblings * 2 - 1, 2) }, ...middle, { gap: "end", to: Math.min(page + siblings * 2 + 1, count - 1) }, count];
}

/** “Rows per page” as a small listbox: arrows, Home / End, Enter, Escape and type a digit. */
function PageSizeSelect({ value, options, onChange, disabled, reduce, nf, label }: { value: number; options: number[]; onChange: (n: number) => void; disabled: boolean; reduce: boolean; label: string; nf: Intl.NumberFormat }) {
  const fieldSkin = useSkin("field", "control");
  const menuSkin = useSkin("menu", "float");
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const current = Math.max(0, options.indexOf(value));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const show = (at: number) => {
    setActive(at);
    setOpen(true);
  };
  const pick = (i: number) => {
    setOpen(false);
    if (options[i] !== undefined && options[i] !== value) onChange(options[i]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    if (!open) {
      if (k === "ArrowDown" || k === "ArrowUp") {
        e.preventDefault();
        show(current);
      }
      return;
    }
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, Math.max(0, a + (k === "ArrowDown" ? 1 : -1))));
    } else if (k === "Home" || k === "End") {
      e.preventDefault();
      setActive(k === "Home" ? 0 : options.length - 1);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      pick(active);
    } else if (k === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (k === "Tab") {
      setOpen(false);
    } else if (/^\d$/.test(k)) {
      const i = options.findIndex((o) => String(o).startsWith(k));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div ref={wrap} className="relative">
      <button
        {...fieldSkin?.host}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-activedescendant={open ? `${uid}-${active}` : undefined}
        aria-labelledby={`${uid}-label ${uid}-value`}
        disabled={disabled}
        onClick={(e) => {
          // Safari never focuses a clicked button, so the keys below (Escape, arrows) would not reach it: focus it here.
          e.currentTarget.focus();
          if (open) setOpen(false);
          else show(current);
        }}
        onKeyDown={onKeyDown}
        className={`inline-flex h-8 items-center gap-1 rounded-full bg-panel ps-3 pe-2 dark:bg-float text-label font-medium leading-5 text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 transition-[scale] active:scale-[0.97] disabled:opacity-50 ${focusRing}`}
      >
        {fieldSkin?.layer}
        <span id={`${uid}-label`} className="sr-only">
          {label}
        </span>
        <span id={`${uid}-value`} className="tabular-nums">
          {nf.format(value)}
        </span>
        <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="flex text-ink-faint">
          <ChevronDown size={16} strokeWidth={1.5} />
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            {...menuSkin?.host}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4, transition: { duration: 0.12 } }}
            transition={spring}
            onMouseDown={(e) => e.preventDefault()}
            className="absolute bottom-[calc(100%+6px)] start-0 z-30 w-[96px] origin-bottom-left rtl:origin-bottom-right rounded-menu bg-panel p-1.5 shadow-resting dark:shadow-hairline"
          >
            {menuSkin?.layer}
            <div role="listbox" id={`${uid}-list`} aria-label={label} className="flex flex-col gap-0.5">
              {options.map((o, i) => (
                <div
                  key={o}
                  id={`${uid}-${i}`}
                  role="option"
                  aria-selected={o === value}
                  onPointerMove={() => i !== active && setActive(i)}
                  onClick={() => pick(i)}
                  className={`flex h-8 cursor-pointer items-center rounded-control-xs px-2.5 text-label leading-5 tabular-nums text-ink ${o === value ? "font-medium" : ""} ${
                    i === active ? "bg-ink/[0.06]" : ""
                  }`}
                >
                  {nf.format(o)}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Pagination({
  total,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  pageSize: sizeProp,
  defaultPageSize,
  onPageSizeChange,
  pageSizes = [10, 20, 50, 100],
  siblings = 1,
  variant = "default",
  showRange = true,
  itemLabel,
  locale = "en-US",
  disabled = false,
  "aria-label": ariaLabel = "Pagination",
  labels: labelsProp,
  className = "",
  ref,
  onKeyDown: onKeyDownProp,
  ...rest
}: PaginationProps) {
  const labels = { ...LABELS, ...labelsProp };
  const uid = useId();
  const reduce = useReduceMotion();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const [ownSize, setOwnSize] = useState(defaultPageSize ?? pageSizes[0] ?? 10);
  const size = Math.max(1, sizeProp ?? ownSize);
  const count = Math.max(1, Math.ceil(total / size));
  const [ownPage, setOwnPage] = useState(defaultPage);
  const page = Math.min(Math.max(1, pageProp ?? ownPage), count);
  const nav = useRef<HTMLElement>(null);
  const navRef = useMergedRefs(nav, ref);
  // The live region speaks only after the user moves the pager, so a parent stepping pages on its own stays quiet.
  const [announce, setAnnounce] = useState(false);
  // Once the line has been read, clear it, so a later page change made by the parent is not announced.
  useEffect(() => {
    if (!announce) return;
    const id = setTimeout(() => setAnnounce(false), 1500);
    return () => clearTimeout(id);
  }, [announce, page, size]);

  const go = (next: number) => {
    const p = Math.min(Math.max(1, next), count);
    if (p === page) return;
    setAnnounce(true);
    if (pageProp === undefined) setOwnPage(p);
    onPageChange?.(p);
  };
  // A new page size keeps the first visible row on screen.
  const resize = (next: number) => {
    const first = (page - 1) * size;
    setAnnounce(true);
    if (sizeProp === undefined) setOwnSize(next);
    onPageSizeChange?.(next);
    const p = Math.floor(first / next) + 1;
    if (pageProp === undefined) setOwnPage(p);
    if (p !== page) onPageChange?.(p);
  };

  // Arrows, Home and End anywhere in the pager; focus follows the current page so you can keep pressing.
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    // Left and right follow the writing direction.
    const key = logicalKey(e.key, isRtl(e.currentTarget));
    const target =
      key === "ArrowLeft" ? page - 1 : key === "ArrowRight" ? page + 1 : e.key === "Home" ? 1 : e.key === "End" ? count : e.key === "PageUp" ? page - 5 : e.key === "PageDown" ? page + 5 : null;
    if (target === null) return;
    e.preventDefault();
    go(target);
    requestAnimationFrame(() => (nav.current?.querySelector('[aria-current="page"]') as HTMLElement | null)?.focus());
  };

  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  const range = `${nf.format(from)}–${nf.format(to)}`;
  const roll = reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } } : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 } };

  const arrow = (dir: -1 | 1) => {
    const off = disabled || (dir < 0 ? page <= 1 : page >= count);
    const Icon = dir < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={dir < 0 ? labels.previous : labels.next}
        // aria-disabled, not disabled: focus stays on the arrow when it reaches the first or last page.
        aria-disabled={off || undefined}
        onClick={() => !off && go(page + dir)}
        className={`grid size-8 shrink-0 place-items-center rounded-full bg-panel text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 dark:bg-float transition-[scale,opacity] ${off ? "cursor-default opacity-40" : "active:scale-[0.94]"} ${focusRing}`}
      >
        <Icon size={16} strokeWidth={1.5} />
      </button>
    );
  };

  const status = (
    <p className="flex min-w-0 max-w-full items-center gap-1 overflow-hidden text-label leading-5 text-ink-muted tabular-nums">
      <span aria-live="polite" className="sr-only">
        {announce && `${range} ${labels.of} ${nf.format(total)}${itemLabel ? ` ${itemLabel}` : ""}`}
      </span>
      <span aria-hidden className="relative inline-grid overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={range} {...roll} transition={reduce ? { duration: 0.12 } : spring} className="whitespace-nowrap text-ink">
            {range}
          </motion.span>
        </AnimatePresence>
      </span>
      <span aria-hidden className="whitespace-nowrap">
        {labels.of} {nf.format(total)}
        {itemLabel ? ` ${itemLabel}` : ""}
      </span>
    </p>
  );

  if (variant === "compact") {
    return (
      <nav
        {...rest}
        ref={navRef}
        aria-label={ariaLabel}
        onKeyDown={(event) => {
          onKeyDownProp?.(event);
          if (!event.defaultPrevented) onKeyDown(event);
        }}
        className={`inline-flex items-center gap-2 ${disabled ? "opacity-60" : ""} ${className}`}
      >
        {arrow(-1)}
        <span aria-live="polite" className="sr-only">
          {announce && labels.pageOf(nf.format(page), nf.format(count))}
        </span>
        <span aria-hidden className="min-w-[96px] px-1 text-center text-label leading-5 text-ink-muted tabular-nums">
          {labels.pageWord}{" "}
          <span className="relative inline-grid overflow-hidden align-bottom">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={page} {...roll} transition={reduce ? { duration: 0.12 } : spring} className="font-medium text-ink">
                {nf.format(page)}
              </motion.span>
            </AnimatePresence>
          </span>{" "}
          {labels.of} {nf.format(count)}
        </span>
        {arrow(1)}
      </nav>
    );
  }

  const slots = pageSlots(page, count, Math.max(0, siblings));
  // Where the row would not fit, the neighbours step aside and the arrows reach them: below 21rem (a 320 px phone),
  // or below 560 px once page numbers reach four digits.
  const narrow = count >= 1000 ? "@max-[560px]:hidden" : "@max-[21rem]:hidden";

  return (
    // Narrower than 560 px: two aligned rows (size + range, then the pager edge to edge). Wider: one row.
    <div {...rest} ref={ref as Ref<HTMLDivElement>} onKeyDown={onKeyDownProp} className={`@container flex w-full flex-wrap items-center gap-x-4 gap-y-3 ${className}`}>
      {(pageSizes.length > 0 || showRange) && (
        // The range drops to its own line rather than being cut when it does not fit beside the size select.
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 @[560px]:w-auto @[560px]:justify-start">
          {pageSizes.length > 0 && (
            <div className="flex items-center gap-2">
              <span aria-hidden className="whitespace-nowrap text-label leading-5 text-ink-muted @max-[420px]:hidden">
                {labels.rowsPerPage}
              </span>
              <PageSizeSelect value={size} options={pageSizes.includes(size) ? pageSizes : [...pageSizes, size].sort((a, b) => a - b)} onChange={resize} disabled={disabled} reduce={reduce} nf={nf} label={labels.rowsPerPage} />
            </div>
          )}
          {showRange && status}
        </div>
      )}
      <nav ref={nav} aria-label={ariaLabel} onKeyDown={onKeyDown} className="flex w-full items-center justify-between gap-1 @[560px]:ms-auto @[560px]:w-auto @[560px]:justify-start">
        {arrow(-1)}
        <ul className="flex items-center gap-0.5">
          {slots.map((s) =>
            typeof s === "number" ? (
              <li key={s} className={s !== page && s !== 1 && s !== count ? narrow : undefined}>
                <button
                  type="button"
                  aria-label={labels.page(nf.format(s))}
                  aria-current={s === page ? "page" : undefined}
                  disabled={disabled}
                  onClick={() => go(s)}
                  className={`relative h-8 min-w-8 rounded-full px-1.5 text-label font-medium leading-5 tabular-nums transition-colors ${
                    s === page ? "text-ink" : "text-ink-muted enabled:hover:bg-ink/[0.04] enabled:hover:text-ink"
                  } ${focusRing}`}
                >
                  {s === page && (
                    <motion.span layoutId={reduce ? undefined : `${uid}-page`} transition={spring} aria-hidden className="absolute inset-0 rounded-full bg-panel shadow-control dark:bg-float" />
                  )}
                  <span className="relative">{nf.format(s)}</span>
                </button>
              </li>
            ) : (
              <li key={s.gap}>
                <button
                  type="button"
                  aria-label={labels.jumpTo(nf.format(s.to))}
                  title={labels.page(nf.format(s.to))}
                  disabled={disabled}
                  onClick={() => go(s.to)}
                  className={`grid h-8 w-7 place-items-center rounded-full text-label font-medium text-ink-faint transition-colors enabled:hover:bg-ink/[0.04] enabled:hover:text-ink ${focusRing}`}
                >
                  …
                </button>
              </li>
            )
          )}
        </ul>
        {arrow(1)}
      </nav>
    </div>
  );
}
