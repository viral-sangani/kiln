/*!
 * Kiln · Porcelain · Filter chips
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/filter-chips.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/chip-group/chip-group.tsx @ 8302b52 (the
 * "+N more" fold). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: a space between the label and the count, so a chip's name reads "Open 4" (accessibility fix). `maxVisible`
 * folds the rest behind a "+N more" chip that opens them in a cascade, while the row's height follows.
 */
"use client";

import { useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { fillLabel } from "../../../../core/controls.js";
import { useFollowHeight } from "../../../../core/forms.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { ActionSwapText } from "../actions/action-swap.js";

export interface FilterChipOption {
  value: string;
  label: string;
  /** Rows with this value, shown after the label. */
  count?: number;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
  disabled?: boolean;
}

export type FilterChipsSize = "sm" | "md" | "lg";

export interface FilterChipsProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  options: FilterChipOption[];
  /** The selected values. Empty means everything (the All chip is on). */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Several chips at once (toggle buttons) or one at a time (a radio group). */
  multiple?: boolean;
  /** The chip that clears the selection. Pass a string to rename it, or false to hide it. */
  all?: boolean | string;
  /** The count on the All chip. Defaults to the sum of the option counts. */
  allCount?: number;
  /** The text link that clears the selection; it shows while something is selected. False hides it. */
  clearLabel?: string | false;
  /** Chip height: 32, 36 or 40 px (sm, md, lg), matching Button. */
  size?: FilterChipsSize;
  /** BCP 47 locale for the counts, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  /** Chips shown before the rest fold behind a "+N more" chip, e.g. 6. Chips picked before it folds stay in view. */
  maxVisible?: number;
  /** The fold chip's text while folded, e.g. (n) => `${n} more tags`. Default "+N more". */
  moreLabel?: (hidden: number) => string;
  /** The fold chip's text while open, e.g. "Fewer". Default "Show less". */
  lessLabel?: string;
  disabled?: boolean;
  /** Names the group for screen readers, e.g. "Filter by stage". */
  "aria-label"?: string;
  /** The other words it writes itself, to translate them, e.g. `{ all: "Alle", clearName: "Filter: {clear}" }`. */
  labels?: Partial<FilterChipsLabels>;
  className?: string;
}

/** The words Filter chips writes itself, besides `clearLabel`, `moreLabel` and `lessLabel`. */
export interface FilterChipsLabels {
  /** The chip that clears the selection, unless `all` names it: "All". */
  all: string;
  /** The clear link's name; `{clear}` is `clearLabel`, the part that shows: "{clear} filters". */
  clearName: string;
}

const DEFAULT_LABELS: FilterChipsLabels = {
  all: "All",
  clearName: "{clear} filters",
};

const spring = springs.snap;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const ALL = "\u0000all";
/** Roving-focus key of the "+N more" chip; the NUL keeps it from matching an option value. */
const MORE = "\u0000more";

const SIZES: Record<FilterChipsSize, { chip: string; text: string; count: string; icon: string; check: number }> = {
  sm: { chip: "h-8 gap-1.5 px-2.5", text: "text-label leading-5", count: "text-caption leading-4", icon: "[&_svg]:size-4", check: 14 },
  md: { chip: "h-9 gap-1.5 px-3", text: "text-label leading-5", count: "text-caption leading-4", icon: "[&_svg]:size-4", check: 16 },
  lg: { chip: "h-10 gap-2 px-3.5", text: "text-body leading-5", count: "text-label leading-5", icon: "[&_svg]:size-4", check: 16 },
};

function Check({ size, reduce }: { size: number; reduce: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <motion.path d="M3 8.5 6.5 12 13 4.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: "easeOut", delay: reduce ? 0 : 0.05 }} />
    </svg>
  );
}

export function FilterChips({
  options,
  value,
  defaultValue,
  onValueChange,
  multiple = true,
  all = true,
  allCount,
  clearLabel = "Clear",
  size = "md",
  locale = "en-US",
  maxVisible,
  moreLabel = (hidden) => `+${hidden} more`,
  lessLabel = "Show less",
  disabled = false,
  "aria-label": ariaLabel = "Filters",
  labels,
  className = "",
  ref,
  ...rest
}: FilterChipsProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const s = SIZES[size];
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const selected = value ?? own;
  const on = new Set(selected);
  const chips = useRef(new Map<string, HTMLButtonElement>());
  const [focusKey, setFocusKey] = useState<string | null>(null);
  // "+N more" (Arc's Chip group): the chips past maxVisible fold away; the ones picked when it last folded stay out.
  const [expanded, setExpanded] = useState(false);
  const [pinned, setPinned] = useState<string[]>(selected);
  const foldable = maxVisible !== undefined && options.length > maxVisible;
  const shown = !foldable || expanded ? options : options.filter((o, i) => i < maxVisible || pinned.includes(o.value) || on.has(o.value));
  const hidden = options.length - shown.length;
  const showMore = foldable && (expanded || hidden > 0);
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // The caller's ref and native props go to the outermost element: the frame when the chips fold, else the group.
  const setFrame = useMergedRefs(frame, ref);
  const setContent = useMergedRefs(content, ref);
  useFollowHeight(frame, content, `${expanded}|${selected.join(",")}`, reduce);

  const commit = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const toggle = (v: string) => {
    if (v === ALL) return commit([]);
    // one at a time: a second click goes back to All, or keeps the choice when there is no All chip
    if (!multiple) return commit(on.has(v) ? (all === false ? selected : []) : [v]);
    commit(on.has(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  };

  const allLabel = all === false ? null : typeof all === "string" ? all : t.all;
  const total = allCount ?? (options.some((o) => o.count !== undefined) ? options.reduce((n, o) => n + (o.count ?? 0), 0) : undefined);
  const items: (FilterChipOption & { key: string })[] = [
    ...(allLabel ? [{ value: ALL, key: ALL, label: allLabel, count: total }] : []),
    ...shown.map((o) => ({ ...o, key: o.value })),
  ];
  const isOn = (k: string) => (k === ALL ? selected.length === 0 : on.has(k));
  const enabled = [...items, ...(showMore ? [{ value: MORE, key: MORE, label: "" }] : [])].filter((o) => !o.disabled && !disabled);
  // One chip is in the Tab order: the last focused, else the first selected, else the first.
  const tabKey =
    (focusKey && enabled.some((o) => o.key === focusKey) ? focusKey : null) ?? enabled.find((o) => isOn(o.key))?.key ?? enabled[0]?.key;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, key: string) => {
    const i = enabled.findIndex((o) => o.key === key);
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % enabled.length
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + enabled.length) % enabled.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? enabled.length - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = enabled[to].key;
    setFocusKey(next);
    chips.current.get(next)?.focus();
    // a radio group selects as focus moves (the fold chip only takes focus)
    if (next === MORE) return;
    if (!multiple && next !== ALL) commit([next]);
    else if (!multiple && next === ALL) commit([]);
  };

  const showClear = clearLabel !== false && selected.length > 0 && !disabled;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 };
  const toggleMore = () => {
    if (expanded) setPinned(selected);
    setExpanded(!expanded);
  };

  const folds = maxVisible !== undefined;
  const group = (
    <div
      {...(folds ? {} : rest)}
      ref={folds ? content : setContent}
      role={multiple ? "group" : "radiogroup"}
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={`flex flex-wrap items-center gap-2 ${disabled ? "opacity-50" : ""} ${className}`}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((o) => {
          const active = isOn(o.key);
          const off = disabled || o.disabled;
          // Chips the fold chip reveals grow in one after another, in reading order.
          const order = options.findIndex((x) => x.value === o.key) - (maxVisible ?? 0);
          return (
            <motion.button
              key={o.key}
              initial={pop}
              animate={{ opacity: 1, scale: 1, transition: reduce ? spring : { ...spring, delay: expanded && order >= 0 ? Math.min(order * 0.03, 0.3) : 0 } }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}
              ref={(el) => {
                if (el) chips.current.set(o.key, el);
                else chips.current.delete(o.key);
              }}
              type="button"
              layout={reduce ? false : "position"}
              transition={spring}
              role={multiple ? undefined : "radio"}
              aria-pressed={multiple ? active : undefined}
              aria-checked={multiple ? undefined : active}
              disabled={off}
              tabIndex={o.key === tabKey ? 0 : -1}
              whileTap={reduce || off ? undefined : { scale: 0.96 }}
              onFocus={() => setFocusKey(o.key)}
              onKeyDown={(e) => onKeyDown(e, o.key)}
              onClick={() => toggle(o.key)}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-150 disabled:cursor-not-allowed ${s.chip} ${s.text} ${s.icon} ${
                active
                  ? "bg-signal-wash text-signal-ink shadow-[inset_0_0_0_1px_var(--kiln-signal)]"
                  : `bg-panel text-ink shadow-[inset_0_0_0_1px_var(--kiln-line)] ${off ? "opacity-50" : "hover:bg-inset"}`
              } ${ring}`}
            >
              {/* multi select: a check draws in on the chip; the row reflows around it */}
              <AnimatePresence initial={false}>
                {multiple && active && o.key !== ALL && (
                  <motion.span
                    key="check"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}
                    animate={{ opacity: 1, width: s.check, marginRight: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}
                    transition={spring}
                    className="flex shrink-0"
                  >
                    <Check size={s.check} reduce={reduce} />
                  </motion.span>
                )}
              </AnimatePresence>
              {o.icon && <span className={`flex shrink-0 ${active ? "" : "text-ink-muted"}`}>{o.icon}</span>}
              <span>{o.label}</span>{" "}
              {o.count !== undefined && (
                <span className={`tabular-nums ${s.count} ${active ? "text-signal-ink" : "text-ink-faint"}`}>{o.count.toLocaleString(locale)}</span>
              )}
            </motion.button>
          );
        })}
        {showMore && (
          <motion.button
            key={MORE}
            ref={(el) => {
              if (el) chips.current.set(MORE, el);
              else chips.current.delete(MORE);
            }}
            type="button"
            layout={reduce ? false : "position"}
            transition={spring}
            aria-expanded={expanded}
            disabled={disabled}
            tabIndex={MORE === tabKey ? 0 : -1}
            whileTap={reduce || disabled ? undefined : { scale: 0.96 }}
            onFocus={() => setFocusKey(MORE)}
            onKeyDown={(e) => onKeyDown(e, MORE)}
            onClick={toggleMore}
            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-inset font-medium tabular-nums text-ink-muted shadow-[inset_0_0_0_1px_var(--kiln-line)] transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed ${s.chip} ${s.text} ${ring}`}
          >
            <ActionSwapText text={expanded ? lessLabel : moreLabel(hidden)} effect="roll" />
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {showClear && (
          <motion.button
            key="clear"
            type="button"
            layout={reduce ? false : "position"}
            initial={pop}
            animate={{ opacity: 1, scale: 1 }}
            exit={pop}
            transition={spring}
            onClick={() => {
              commit([]);
              // focus goes to the All chip (or the first chip) so the keyboard stays in the group
              const first = items[0]?.key;
              if (first) {
                setFocusKey(first);
                requestAnimationFrame(() => chips.current.get(first)?.focus());
              }
            }}
            aria-label={fillLabel(t.clearName, { clear: clearLabel })}
            className={`inline-flex ${size === "sm" ? "h-7" : "h-8"} shrink-0 items-center rounded-full px-1.5 text-label font-medium leading-5 text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline ${ring}`}
          >
            {clearLabel}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );

  // With a fold, the chips sit in a frame that springs to their new height as the fold opens and closes.
  return maxVisible === undefined ? (
    group
  ) : (
    <div {...rest} ref={setFrame} className="min-w-0">
      {group}
    </div>
  );
}
