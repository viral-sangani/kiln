/*!
 * Kiln · Porcelain · Expandable tabs
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/expandable-tabs.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities and the panel radius; the full tabs pattern (roving focus with the arrow keys,
 * Home and End, manual activation, and a labelled tab panel that the active tab controls); disabled tabs; the active
 * label animates to its natural width instead of a measured one; Escape and a press outside close it and focus goes
 * back to its tab; the shared state and measuring helpers; Kiln's reduced-motion hook, with instant exits.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { isRtl, logicalKey, rovingIndex } from "../../../../core/controls.js";
import { useElementSize, usePressOutside } from "../../../../core/gestures.js";

export interface ExpandableTabsItem {
  /** Unique key, used in `value`, e.g. "inbox". */
  id: string;
  /** Shown beside the icon while the tab is open, and always its accessible name, e.g. "Inbox". */
  label: string;
  /** A 16 px glyph shown at all times, e.g. `<Inbox />`. */
  icon: ReactNode;
  /** The panel that grows out above the bar while this tab is open. */
  content: ReactNode;
  /** Greys the tab out and skips it with the arrow keys. */
  disabled?: boolean;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ExpandableTabsProps extends NativeDiv {
  /** The tabs, each with an icon, a label and a panel. */
  items: ExpandableTabsItem[];
  /** The open tab's id, or null for the bar alone, when you control it. */
  value?: string | null;
  /** The tab open at first when uncontrolled. Default: none, the bar alone. */
  defaultValue?: string | null;
  /** Called with a tab's id when it opens, and with null when the panel closes. */
  onValueChange?: (value: string | null) => void;
  /** Names the tab list, e.g. "Quick panels". */
  "aria-label"?: string;
}

// Real width and height, tuned tight so the bar feels controlled rather than elastic.
const SHELL = { type: "spring", duration: 0.55, bounce: 0.06 } as const;
const TAB = { type: "spring", duration: 0.45, bounce: 0.04 } as const;
const CONTENT = { type: "spring", duration: 0.45, bounce: 0.08 } as const;
/** The bar: p-2 (16) around a 36 px tab. */
const BAR = 52;
const GAP = 4;
const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

/**
 * A small bar of icon tabs; opening one names it and grows a panel out above the bar, and the panel closes again on
 * a second press, Escape or a press outside. For quick panels over a page: a mini inbox, a player, filters.
 */
export function ExpandableTabs({ items, value, defaultValue = null, onValueChange, "aria-label": label = "Tabs", className = "", onKeyDown, ref, ...rest }: ExpandableTabsProps) {
  const groupSkin = useSkin("group", "control");
  const id = useId();
  const reduce = useReduceMotion();
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [sizer, panelSize] = useElementSize();
  const [bar, barSize] = useElementSize();
  const [current, setCurrent] = useControllableState<string | null>(value, defaultValue, onValueChange);
  const active = items.find((item) => item.id === current && !item.disabled) ?? null;
  const activeIndex = active ? items.indexOf(active) : -1;
  const isOff = (i: number) => Boolean(items[i]?.disabled);
  const [stop, setStop] = useState(() => (activeIndex >= 0 ? activeIndex : rovingIndex("Home", 0, items.length, (i) => !isOff(i))));
  const tabStop = isOff(stop) || stop >= items.length ? rovingIndex("Home", 0, items.length, (i) => !isOff(i)) : stop;

  const panel = useRef<HTMLDivElement>(null);
  const [panelStop, setPanelStop] = useState(true);
  useEffect(() => {
    setPanelStop(!panel.current?.querySelector(TABBABLE));
  });

  const close = (refocus: boolean) => {
    if (refocus && root.current?.contains(document.activeElement) && activeIndex >= 0) tabs.current[activeIndex]?.focus();
    setCurrent(null);
  };
  usePressOutside(active !== null, root, () => setCurrent(null));

  const onRootKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && active) {
      event.preventDefault();
      close(true);
      return;
    }
    const at = tabs.current.indexOf(event.target as HTMLButtonElement);
    if (at < 0 || event.key === "ArrowUp" || event.key === "ArrowDown") return;
    const to = rovingIndex(logicalKey(event.key, isRtl(event.currentTarget)), at, items.length, (i) => !isOff(i));
    if (to < 0) return;
    // Manual activation: the arrows move focus, Enter or Space opens.
    event.preventDefault();
    setStop(to);
    tabs.current[to]?.focus();
  };

  // Closed: the bar's natural width. Open: wide and tall enough for the largest panel, so switching tabs never
  // resizes the shell. Nothing measured (no layout yet): natural size.
  const width = barSize ? Math.max(barSize.width + 16, active && panelSize ? panelSize.width : 0) : undefined;
  const height = active && panelSize ? panelSize.height + BAR + GAP : BAR;

  return (
    <LayoutGroup id={id}>
      <motion.div
        {...groupSkin?.host}
        {...rest}
        ref={rootRef}
        onKeyDown={onRootKeyDown}
        initial={false}
        animate={{ width: width ?? "auto", height }}
        transition={reduce ? { duration: 0 } : SHELL}
        data-state={active ? "open" : "closed"}
        className={`relative flex max-w-full flex-col justify-end overflow-hidden rounded-panel-lg bg-panel shadow-floating ${className}`}
      >
        {groupSkin?.layer}
        {/* Every panel stacked, invisible, to find the largest. Hidden from focus and screen readers. */}
        <div ref={sizer} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 grid w-max px-4 pt-4" style={{ paddingBottom: GAP }}>
          {items.map((item) => (
            <div key={item.id} className="col-start-1 row-start-1 w-max">
              {item.content}
            </div>
          ))}
        </div>

        <div className="absolute inset-x-0 top-0 overflow-hidden px-4 pt-4" style={{ bottom: BAR + GAP }}>
          <AnimatePresence mode="popLayout" initial={false}>
            {active && (
              <motion.div
                key={active.id}
                ref={panel}
                role="tabpanel"
                id={`${id}-panel`}
                aria-labelledby={`${id}-tab-${active.id}`}
                tabIndex={panelStop ? 0 : undefined}
                initial={reduce ? { opacity: 0 } : { y: -8, scale: 0.98, opacity: 0, filter: "blur(4px)" }}
                animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: -6, scale: 0.98, opacity: 0, filter: "blur(4px)", transition: { duration: 0.08, ease: easings.out } }}
                transition={reduce ? { duration: 0.15 } : CONTENT}
                style={{ transformOrigin: "top center" }}
                className={`w-max max-w-full rounded-nested ${ring}`}
              >
                {active.content}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* In flow at the bottom: before anything is measured, the shell takes the bar's natural size. */}
        <div className="relative flex shrink-0 justify-center p-2" style={{ height: BAR }}>
          <div ref={bar} role="tablist" aria-label={label} aria-orientation="horizontal" className="flex w-max items-center gap-1">
            {items.map((item, i) => {
              const on = item.id === active?.id;
              return (
                <motion.button
                  key={item.id}
                  ref={(el: HTMLButtonElement | null) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${item.id}`}
                  aria-selected={on}
                  aria-controls={on ? `${id}-panel` : undefined}
                  tabIndex={i === tabStop ? 0 : -1}
                  disabled={item.disabled}
                  onFocus={() => setStop(i)}
                  onClick={() => setCurrent(on ? null : item.id)}
                  layout={reduce ? false : "position"}
                  transition={reduce ? { duration: 0 } : TAB}
                  className={`relative isolate flex h-9 min-w-8 shrink-0 items-center justify-center rounded-control px-2 text-body font-medium transition-colors disabled:opacity-45 ${
                    on ? "ps-2.5 pe-3.5 text-ink" : "text-ink-muted enabled:hover:text-ink"
                  } ${ring}`}
                >
                  {on && <motion.span aria-hidden layoutId="pill" transition={reduce ? { duration: 0 } : TAB} className="absolute inset-0 -z-10 rounded-control bg-tint" />}
                  <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">{item.icon}</span>
                  {/* Folded to zero width when closed, never removed: the label stays the tab's name. */}
                  <motion.span
                    initial={false}
                    animate={reduce ? { width: on ? "auto" : 0, opacity: on ? 1 : 0 } : { width: on ? "auto" : 0, opacity: on ? 1 : 0, filter: on ? "blur(0px)" : "blur(3px)" }}
                    transition={reduce ? { duration: 0 } : on ? TAB : { duration: 0.16, ease: easings.out }}
                    className="inline-block overflow-hidden whitespace-nowrap"
                  >
                    <span className="inline-block ps-2">{item.label}</span>
                  </motion.span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </LayoutGroup>
  );
}
