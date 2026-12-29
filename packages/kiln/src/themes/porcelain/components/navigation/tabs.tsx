/*!
 * Kiln · Porcelain · Tabs
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/navigation/tabs.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the panel is a Tab stop only while nothing in it can take focus (accessibility fix, WAI-ARIA APG).
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type TabsVariant = "underline" | "pill" | "vertical";

export interface TabItem {
  /** Unique key, used in `value`, e.g. "scans". Any text: ids are built from the position. */
  value: string;
  /** The tab's text, e.g. "Scans". */
  label: string;
  /** A glyph before the label (16 px reads best). */
  icon?: ReactNode;
  /** A small count after the label, e.g. 12. */
  count?: number | string;
  /** Greys the tab out and skips it with the arrow keys. */
  disabled?: boolean;
  /** The panel for this tab. Leave it out when the view lives somewhere else. */
  content?: ReactNode;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange">;

/** Other props, such as `style`, `id`, `data-*` and handlers, go on the root. */
export interface TabsProps extends NativeDiv {
  /** The tabs, in order. */
  items: TabItem[];
  /** The selected tab's value, when you control it. */
  value?: string;
  /** The tab selected at first when uncontrolled. Defaults to the first enabled tab. */
  defaultValue?: string;
  /** Called with a tab's value when it is selected. */
  onValueChange?: (value: string) => void;
  /** Underline for page sections, pill for compact view switches, vertical for settings. Defaults to pill with GlassSurfaces and underline otherwise. */
  variant?: TabsVariant;
  /** Tab height: sm 32 px, md 36 px. */
  size?: "sm" | "md";
  /** Hug keeps every tab at its natural width; stretch shares the width equally. */
  layout?: "hug" | "stretch";
  /** Accessible name for the tab list, e.g. "Record sections". */
  label?: string;
}

const spring = springs.glide;
/** Width of the edge fade on a scrolling tab row (and the room kept around the selected tab). */
const fade = 40;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
// What can take focus inside a panel.
const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';

const SIZES = {
  sm: { h: "h-8", text: "text-label", gap: "gap-1.5", box: "h-6 px-2", pill: "h-6 px-2.5", row: "px-2.5" },
  md: { h: "h-9", text: "text-body/5", gap: "gap-2", box: "h-7 px-2.5", pill: "h-7 px-3", row: "px-3" },
};

export function Tabs({ items, value, defaultValue, onValueChange, variant: requestedVariant, size = "md", layout = "hug", label, className = "", ref, ...rest }: TabsProps) {
  const lensSkin = useSkin("lens", requestedVariant === "vertical" ? "selection" : "plain");
  const lens = useRef<HTMLSpanElement>(null);
  const followLens = lensSkin?.moved && (() => lens.current && lensSkin.moved?.(lens.current));
  const id = useId();
  const reduce = useReduceMotion();
  const [inner, setInner] = useState(defaultValue ?? items.find((t) => !t.disabled)?.value);
  // The first panel renders as is (no fade on page load); later switches fade in.
  const [switched, setSwitched] = useState(false);
  const current = value ?? inner;
  const track = useSkin("track", !requestedVariant || requestedVariant === "pill" ? "tabs" : "plain", reduce, current);
  const variant = requestedVariant ?? (track ? "pill" : "underline");
  // A controlled value that changes from outside fades the new panel in too.
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setSwitched(true);
  }
  const activeAt = items.findIndex((t) => t.value === current);
  const active = items[activeAt];
  const vertical = variant === "vertical";
  const stretch = layout === "stretch" && !vertical;
  const s = SIZES[size];
  const move = reduce ? { duration: 0 } : spring;
  // The panel is a Tab stop only while nothing in it can take focus; otherwise Tab goes from the tab straight to
  // the panel's first control.
  const panel = useRef<HTMLDivElement>(null);
  const [panelStop, setPanelStop] = useState(true);
  useEffect(() => {
    setPanelStop(!panel.current?.querySelector(TABBABLE));
  });

  // A row that scrolls fades the edge that has more tabs past it, so a cut tab reads as "scroll", not a crop.
  const row = useRef<HTMLDivElement>(null);
  // How far each edge stays fully clear: 0 = no fade, 8 = the usual fade, more = a cut sliver of a tab to hide.
  // `rtl`: the row starts at the right, so the start fade is on the right.
  const [edges, setEdges] = useState({ start: 0, end: 0, rtl: false });
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const box = el.getBoundingClientRect();
    // Right to left, scrollLeft runs from 0 down to negative numbers.
    const scrolled = Math.abs(el.scrollLeft);
    let start = scrolled > 1 ? 8 : 0;
    let end = scrolled + el.clientWidth < el.scrollWidth - 1 ? 8 : 0;
    // A tab cut down to a sliver fades out whole instead of reading as a crop: at the start that is an orphan count
    // or label end (up to 56 px); at the end only a bare edge (under 24 px), so a faded next tab still says "more".
    // Distances are measured inward from each edge, so the same rule works both ways.
    const inStart = (x: number) => (rtl ? box.right - x : x - box.left);
    const inEnd = (x: number) => (rtl ? x - box.left : box.right - x);
    for (const tab of el.querySelectorAll<HTMLElement>('[role="tab"]')) {
      const r = tab.getBoundingClientRect();
      const [near, far] = rtl ? [r.right, r.left] : [r.left, r.right];
      if (start && inStart(near) < 0 && inStart(far) > 0 && inStart(far) < 56) start = inStart(far);
      if (end && inEnd(far) < 0 && inEnd(near) > 0 && inEnd(near) < 24) end = inEnd(near);
    }
    setEdges((e) => (e.start === start && e.end === end && e.rtl === rtl ? e : { start, end, rtl }));
  }, []);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [measure]);
  // Keep the selected tab in view inside the row (scrolls the row only, never the page). By what is on screen, so it
  // works the same right to left.
  useEffect(() => {
    const el = row.current;
    const tab = el?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!el || !tab || el.scrollWidth <= el.clientWidth) return;
    const box = el.getBoundingClientRect();
    const r = tab.getBoundingClientRect();
    // A positive scrollLeft step moves the content left in either direction, so the visual distance works both ways.
    const by = (left: number) => (typeof el.scrollBy === "function" ? el.scrollBy({ left, behavior: reduce ? "auto" : "smooth" }) : (el.scrollLeft += left));
    if (r.left < box.left + fade) by(r.left - box.left - fade);
    else if (r.right > box.right - fade) by(r.right - box.right + fade);
  }, [current, reduce]);
  // The clear part ramps to solid within the fade width (or 12 px past a hidden sliver, so the next tab stays solid).
  const ramp = (clear: number) => (clear > 8 ? clear + 12 : fade);
  const mask =
    edges.start || edges.end
      ? `linear-gradient(to ${edges.rtl ? "left" : "right"}, ${edges.start ? `transparent ${edges.start}px, #000 ${ramp(edges.start)}px` : "#000 0"}, ${
          edges.end ? `#000 calc(100% - ${ramp(edges.end)}px), transparent calc(100% - ${edges.end}px)` : "#000 100%"
        })`
      : undefined;

  const select = (v: string) => {
    setInner(v);
    setSwitched(true);
    if (v !== current) onValueChange?.(v);
  };

  // Roving focus: arrows move and select, Home / End jump; disabled tabs are skipped. Left and right follow the
  // writing direction.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = !vertical && getComputedStyle(e.currentTarget).direction === "rtl";
    const [prev, next] = vertical ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    if (![prev, next, "Home", "End"].includes(e.key)) return;
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const at = tabs.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    e.preventDefault();
    const to = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (at + (e.key === next ? 1 : -1) + tabs.length) % tabs.length;
    tabs[to].focus();
    if (tabs[to].dataset.value) select(tabs[to].dataset.value);
  };

  const list = {
    underline: "relative flex w-max min-w-full gap-1",
    // The kit segmented look: a grey track, the chosen tab a white raised pill.
    pill: `flex w-max gap-0.5 rounded-full bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] p-1 dark:bg-black/25 ${stretch ? "min-w-full" : ""}`,
    vertical: "flex w-full max-w-[248px] shrink-0 flex-col gap-0.5",
  }[variant];

  const tablist = (
    <div {...track?.host} role="tablist" aria-label={label} aria-orientation={vertical ? "vertical" : "horizontal"} onKeyDown={onKeyDown} className={list}>
      {track?.layer}
      {items.map((t, i) => {
        const on = t.value === current;
        const inside = (
          <>
            {t.icon && <span className="flex shrink-0">{t.icon}</span>}
            <span className={vertical ? "min-w-0 flex-1 truncate text-start" : "whitespace-nowrap"}>{t.label}</span>
            {t.count !== undefined && (
              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-current/10 px-1.5 text-caption/4 font-medium tabular-nums">{t.count}</span>
            )}
          </>
        );
        const shared = {
          type: "button" as const,
          role: "tab",
          // By position: a value such as "Free plan" has a space, and an id with one names nothing.
          id: `${id}-tab-${i}`,
          "aria-selected": on,
          // Only the active panel is mounted, so only the active tab points at one.
          "aria-controls": on && t.content !== undefined ? `${id}-panel-${i}` : undefined,
          tabIndex: on ? 0 : -1,
          disabled: t.disabled,
          "data-value": t.value,
          onClick: () => select(t.value),
        };

        if (variant === "underline") {
          return (
            <button key={t.value} {...shared} className={`group relative flex ${s.h} ${stretch ? "flex-1" : "shrink-0"} items-center justify-center rounded-control-sm font-medium disabled:opacity-50 ${focusRing}`}>
              <span
                className={`flex ${s.box} ${s.gap} ${s.text} items-center rounded-control-sm transition-colors ${on ? "text-ink" : "text-ink-muted"} ${t.disabled ? "" : "group-hover:bg-ink/5"}`}
              >
                {inside}
              </span>
              {on && <motion.span layoutId={`${id}-indicator`} transition={move} className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink" />}
            </button>
          );
        }

        if (variant === "pill") {
          return (
            <button
              key={t.value}
              {...shared}
              className={`relative flex ${s.pill} ${stretch ? "flex-1" : "shrink-0"} items-center justify-center rounded-full ${s.text} font-medium transition-colors duration-200 disabled:opacity-50 ${focusRing} ${
                on || track ? "text-ink" : "text-ink-muted enabled:hover:text-ink"
              }`}
            >
              {on && (track ? (
                <span aria-hidden data-glass-highlight="" className="absolute inset-0 rounded-full" />
              ) : (
                <motion.span
                  layoutId={`${id}-indicator`}
                  transition={move}
                  className="absolute inset-0 rounded-full bg-panel shadow-button dark:bg-[color-mix(in_srgb,var(--kiln-ink)_16%,var(--kiln-panel))]"
                />
              ))}
              <span className={`relative flex items-center ${s.gap}`}>{inside}</span>
            </button>
          );
        }

        return (
          <button
            key={t.value}
            {...shared}
            className={`relative flex ${s.h} w-full ${s.row} items-center rounded-control-sm ${s.text} font-medium transition-colors disabled:opacity-50 ${focusRing} ${
              on ? "text-ink" : "text-ink-muted enabled:hover:bg-ink/5"
            }`}
          >
            {on && <motion.span {...lensSkin?.host} ref={lens} onLayoutAnimationStart={followLens} layoutId={`${id}-indicator`} transition={move} className="absolute inset-0 rounded-control-sm bg-float shadow-hairline">{lensSkin?.layer}</motion.span>}
            <span className={`relative flex min-w-0 flex-1 items-center ${s.gap}`}>{inside}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    // minmax(0, 1fr): hugs its tabs when there is room, shrinks (and the row scrolls) when there isn't.
    <div {...rest} ref={ref} className={`${vertical ? "flex items-start gap-6" : "grid grid-cols-[minmax(0,1fr)] content-start gap-4"} ${className}`}>
      {vertical ? (
        tablist
      ) : (
        // A row wider than its container scrolls sideways; the 4 px inset keeps the focus ring visible.
        // The underline baseline sits outside the scroller, so the edge fade never hides it.
        <div className="relative min-w-0">
          {variant === "underline" && <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-rail" />}
          <motion.div
            ref={row}
            layoutScroll
            onScroll={measure}
            style={{ maskImage: mask, WebkitMaskImage: mask }}
            className="-m-1 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tablist}
          </motion.div>
        </div>
      )}

      {active?.content !== undefined && (
        <motion.div
          key={active.value}
          role="tabpanel"
          id={`${id}-panel-${activeAt}`}
          aria-labelledby={`${id}-tab-${activeAt}`}
          ref={panel}
          tabIndex={panelStop ? 0 : undefined}
          // Opacity only: a y offset would push the panel's bottom edge out for a frame.
          initial={switched ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`min-w-0 rounded-control-sm ${vertical ? "flex-1" : ""} ${focusRing}`}
        >
          {active.content}
        </motion.div>
      )}
    </div>
  );
}
