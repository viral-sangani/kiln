/*!
 * Kiln · Porcelain · Button group
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/button-group/button-group.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: utilities instead of the CSS module; Kiln's API (native div props, `aria-label`); the chevron
 * opens Kiln's Dropdown menu, so its rows take every Dropdown menu entry; labels swap through Action swap's text;
 * focus rings sit inside the segments, since the row scrolls when it overflows; the shared highlight, morph and
 * reduced-motion helpers.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { isValidElement, useEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type TargetAndTransition } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { isFocusVisible } from "../../../../core/controls.js";
import { useTravellingHighlight } from "../../../../core/buttons.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { ActionSwapText } from "./action-swap.js";
import { DropdownMenu, type DropdownMenuEntry } from "../overlays/dropdown-menu.js";

export type ButtonGroupVariant = "outline" | "solid";
export type ButtonGroupSize = "sm" | "md";
export type ButtonGroupOrientation = "horizontal" | "vertical";

export interface ButtonGroupItem {
  /** Stable key, e.g. "share". */
  id: string;
  /** The visible text and the name. A new label swaps in place, so "Share" can answer "Copied". */
  label: string;
  /** Every other label it can show, e.g. ["Copied"]. It keeps the widest one's width, so a swap never resizes the row. */
  reserve?: string[];
  /** Before the label, e.g. <Link />. A new icon crossfades in. */
  icon?: ReactNode;
  /** Shows only the icon; the label becomes the name and the tooltip. */
  iconOnly?: boolean;
  /** Shown instead of the label, e.g. a live count. The label stays the name. */
  content?: ReactNode;
  /** Runs on press, e.g. () => copyLink(). */
  onSelect?: () => void;
  /** Makes the segment a link, e.g. "/docs". */
  href?: string;
  /** Dims it and ignores presses; it stays focusable so the keyboard can find it. */
  disabled?: boolean;
}

export interface ButtonGroupMenu {
  /** Names the chevron segment, e.g. "More actions". */
  label: string;
  /** The menu's rows, as for Dropdown menu, e.g. [{ id: "archive", label: "Archive", onSelect: archive }]. */
  items: DropdownMenuEntry[];
}

export interface ButtonGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** The segments, in order. */
  items: ButtonGroupItem[];
  /** Adds a chevron segment at the end that opens more actions in a menu. */
  menu?: ButtonGroupMenu;
  /** Names the group, e.g. "Document actions". */
  "aria-label": string;
  /** Outline is a quiet panel; Solid is the dark fill of a primary action. */
  variant?: ButtonGroupVariant;
  /** 32 or 36 px tall. */
  size?: ButtonGroupSize;
  /** Vertical stacks the segments, for a side panel. */
  orientation?: ButtonGroupOrientation;
  /** When the row does not fit, segments with an icon drop their label and keep the icon. Horizontal only. */
  collapseLabels?: boolean;
  /** Disables every segment and the menu. */
  disabled?: boolean;
}

/** Key of the chevron segment. */
const MENU = "button-group-menu";

const SIZES: Record<ButtonGroupSize, { segment: string; square: string; divider: string; gap: string }> = {
  sm: { segment: "h-[30px] min-w-[30px] px-3 text-label", square: "w-[30px] px-0", divider: "before:inset-y-[9px]", gap: "gap-1.5" },
  md: { segment: "h-[34px] min-w-[34px] px-3.5 text-body", square: "w-[34px] px-0", divider: "before:inset-y-[11px]", gap: "gap-2" },
};

// Solid mixes its highlight, dividers and chevron from the light ink on the dark fill.
const VARIANTS: Record<ButtonGroupVariant, { group: string; highlight: string; divider: string; chevron: string; ring: string }> = {
  outline: {
    group: "border-line-soft bg-panel text-ink dark:border-line dark:bg-transparent",
    highlight: "before:bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] data-[pressed]:before:bg-[color-mix(in_srgb,var(--kiln-ink)_11%,transparent)]",
    divider: "before:bg-line-soft dark:before:bg-line",
    chevron: "text-ink-muted data-[state=open]:text-ink",
    ring: "focus-visible:ring-signal",
  },
  solid: {
    group: "border-contrast bg-contrast text-on-contrast",
    highlight:
      "before:bg-[color-mix(in_srgb,var(--kiln-on-contrast)_14%,var(--kiln-contrast))] data-[pressed]:before:bg-[color-mix(in_srgb,var(--kiln-on-contrast)_22%,var(--kiln-contrast))]",
    divider: "before:bg-[color-mix(in_srgb,var(--kiln-on-contrast)_22%,var(--kiln-contrast))]",
    chevron: "text-[color-mix(in_srgb,var(--kiln-on-contrast)_72%,var(--kiln-contrast))] data-[state=open]:text-on-contrast",
    // The signal ring can sit too close to the dark fill; the light ink always stands out on it.
    ring: "focus-visible:ring-on-contrast",
  },
};

const settled: TargetAndTransition = { opacity: 1, scale: 1, filter: "blur(0px)" };
const iconIn: TargetAndTransition = { opacity: 0, scale: 0.6, filter: "blur(2px)" };
const iconOut: TargetAndTransition = { opacity: 0, scale: 0.6, filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } };

/** Names the icon element, so swapping Link for Check crossfades while a re-render of the same icon stays still. */
function iconKey(node: ReactNode): string {
  if (!isValidElement(node)) return node == null || typeof node === "boolean" ? "" : String(node);
  const type = node.type as string | { displayName?: string; name?: string };
  return typeof type === "string" ? type : (type?.displayName ?? type?.name ?? "icon");
}

const inside = (node: HTMLElement, x: number, y: number) => {
  const rect = node.getBoundingClientRect();
  return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
};
const segmentsIn = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>(":scope > [data-key]") ?? []);
const inert = (node: HTMLElement) => (node as HTMLButtonElement).disabled || node.getAttribute("aria-disabled") === "true";

function SegmentIcon({ icon, reduce }: { icon: ReactNode; reduce: boolean }) {
  return (
    <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center [&_svg]:size-4 [&>*]:[grid-area:1/1]">
      <AnimatePresence initial={false}>
        <motion.span
          key={iconKey(icon)}
          className="grid place-items-center"
          initial={reduce ? { opacity: 0 } : iconIn}
          animate={settled}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : iconOut}
          transition={reduce ? { duration: 0 } : springs.snap}
        >
          {icon}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Related actions joined into one surface: a shared edge and radius, hairline dividers and no gaps. One soft highlight
 * glides between segments under the pointer or keyboard focus, a pressed segment answers in place, a label can swap to
 * confirm ("Copied"), and an optional chevron opens more actions in a menu. Tab visits every segment; arrow keys,
 * Home and End move between them too.
 */
export function ButtonGroup({
  items,
  menu,
  variant = "outline",
  size = "md",
  orientation = "horizontal",
  collapseLabels = true,
  disabled = false,
  className = "",
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  onKeyDown,
  ref,
  ...rest
}: ButtonGroupProps) {
  const groupSkin = useSkin("group", variant === "outline" ? "control" : "plain");
  const reduce = useReduceMotion();
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const vertical = orientation === "vertical";
  const s = SIZES[size];
  const v = VARIANTS[variant];

  // The highlight sits on the pointer's segment, else the pressed one (touch), else the open menu's chevron, else keyboard focus.
  const [hover, setHover] = useState<string | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = hover ?? pressed ?? (menuOpen ? MENU : null) ?? focused;
  const keys = [...items.map((item) => item.id), ...(menu ? [MENU] : [])];
  const keyList = keys.join("\u0000");
  const activeIndex = active ? keys.indexOf(active) : -1;
  // Hovering a disabled segment shows nothing; focus on one still shows where the keyboard is.
  const lit = active !== null && active !== focused && (disabled || items.find((item) => item.id === active)?.disabled) ? null : active;
  const highlight = useTravellingHighlight(root, lit, reduce, keyList);

  // Labels collapse to icons when the row overflows, and come back once the container fits the full row again.
  const [overflowing, setOverflowing] = useState(false);
  const fullWidth = useRef(0);
  const blockedAt = useRef(0);
  const collapsible = collapseLabels && !vertical && items.some((item) => item.icon && !item.iconOnly && item.content === undefined);
  const compact = collapsible && overflowing;
  useEffect(() => {
    const group = root.current;
    const parent = group?.parentElement;
    if (!group || !parent || !collapsible || typeof ResizeObserver === "undefined") return;
    const check = () => {
      const box = getComputedStyle(parent);
      const available = parent.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
      if (group.dataset.compact === undefined) {
        if (group.scrollWidth > group.clientWidth + 1) {
          fullWidth.current = group.scrollWidth + 2;
          blockedAt.current = available;
          setOverflowing(true);
        }
      } else if (available > blockedAt.current && available >= fullWidth.current) setOverflowing(false);
    };
    const observer = new ResizeObserver(check);
    observer.observe(group);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [collapsible, keyList]);

  // Pressing tracks the segment under the finger, so touch gets the highlight a mouse gets on hover.
  useEffect(() => {
    if (!pressed) return;
    const release = () => setPressed(null);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [pressed]);

  const hit = (event: PointerEvent) => {
    for (const node of segmentsIn(root.current)) if (inside(node, event.clientX, event.clientY)) return inert(node) ? null : (node.dataset.key ?? null);
    return null;
  };

  // A label that changes right after its segment is pressed, such as "Copied", is announced once; the quiet revert is not.
  const [announcement, setAnnouncement] = useState("");
  const labels = useRef<Map<string, string> | null>(null);
  const activated = useRef({ key: "", at: 0 });
  const labelList = items.map((item) => `${item.id}\u0000${item.label}`).join("\u0001");
  useEffect(() => {
    const previous = labels.current;
    labels.current = new Map(items.map((item) => [item.id, item.label]));
    if (!previous) return;
    const recent = performance.now() - activated.current.at < 1000;
    const changed = items.filter((item) => recent && item.id === activated.current.key && previous.has(item.id) && previous.get(item.id) !== item.label && item.content === undefined);
    if (changed.length) setAnnouncement(changed.map((item) => item.label).join(", "));
    // labelList carries the only part of items this effect reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelList]);

  const select = (item: ButtonGroupItem) => {
    activated.current = { key: item.id, at: performance.now() };
    item.onSelect?.();
  };
  // The dividers either side of the highlight step aside, so it reads as one shape.
  const quiet = (index: number) => (activeIndex >= 0 && (index === activeIndex || index === activeIndex + 1) ? "" : undefined);
  const press = reduce ? "" : "[&:active:not([aria-disabled=true])>[data-content]]:scale-[0.97] [&>[data-content]]:transition-transform [&>[data-content]]:duration-150";
  const segmentBase = `relative z-[1] inline-flex flex-none select-none items-center whitespace-nowrap font-medium leading-none tracking-[-0.006em] outline-none [-webkit-tap-highlight-color:transparent] rounded-[calc(var(--kiln-radius-control)-1px)] focus-visible:ring-2 focus-visible:ring-inset ${v.ring} aria-disabled:cursor-not-allowed disabled:cursor-not-allowed ${s.segment} ${vertical ? "w-full justify-start" : "justify-center"} ${press}`;
  const divider = (index: number) =>
    index === 0
      ? ""
      : `before:pointer-events-none before:absolute before:transition-opacity before:duration-150 data-[quiet]:before:opacity-0 ${v.divider} ${vertical ? "before:inset-x-[10px] before:top-[-0.5px] before:h-px" : `before:left-[-0.5px] before:w-px ${s.divider}`}`;

  const segments = items.map((item, index) => {
    const off = !!item.disabled && !disabled;
    const square = item.iconOnly || (compact && !!item.icon && item.content === undefined);
    const named = square || item.content !== undefined;
    const common = {
      "data-key": item.id,
      "data-quiet": quiet(index),
      "aria-label": named ? item.label : undefined,
      title: square ? item.label : undefined,
      className: `${segmentBase} ${divider(index)} ${square ? `${s.square} ${vertical ? "justify-center" : ""}` : ""}`,
    };
    const body = (
      <span data-content="" className={`relative inline-flex items-center ${s.gap} ${off ? "opacity-40" : ""}`}>
        {item.icon ? <SegmentIcon icon={item.icon} reduce={reduce} /> : null}
        {item.content !== undefined ? (
          <span aria-hidden="true" className="inline-flex items-center tabular-nums">
            {item.content}
          </span>
        ) : square ? null : (
          <ActionSwapText text={item.label} reserve={item.reserve} align={vertical ? "start" : "center"} />
        )}
      </span>
    );
    if (item.href && !off && !disabled)
      return (
        <a key={item.id} {...common} href={item.href} onClick={() => select(item)}>
          {body}
        </a>
      );
    return (
      <button key={item.id} {...common} type="button" disabled={disabled} aria-disabled={off || undefined} onClick={off ? undefined : () => select(item)}>
        {body}
      </button>
    );
  });

  return (
    <div
      {...groupSkin?.host}
      {...rest}
      ref={merged}
      role="group"
      aria-disabled={disabled || undefined}
      data-orientation={orientation}
      data-compact={compact ? "" : undefined}
      onPointerMove={(event) => {
        if (event.pointerType !== "touch") setHover(hit(event));
        onPointerMove?.(event);
      }}
      onPointerLeave={(event) => {
        setHover(null);
        onPointerLeave?.(event);
      }}
      onPointerDown={(event) => {
        if (event.button === 0) setPressed(hit(event));
        onPointerDown?.(event);
      }}
      // Keyboard focus shows the highlight; a mouse click focuses without it, so nothing stays lit after the pointer leaves.
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement;
        const key = target.dataset.key;
        if (key !== undefined) setFocused(isFocusVisible(target) ? key : null);
        onFocus?.(event);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        if (!root.current?.contains(event.relatedTarget as Node | null)) setFocused(null);
        onBlur?.(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        // Disabled segments stay focusable (aria-disabled), so the keyboard can find them and hear why nothing happens.
        const list = segmentsIn(root.current).filter((node) => !(node as HTMLButtonElement).disabled);
        const index = list.findIndex((node) => node === document.activeElement);
        if (index < 0) return;
        const rtl = !vertical && getComputedStyle(root.current!).direction === "rtl";
        const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
        const backward = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
        const last = list.length - 1;
        const target = event.key === forward ? (index === last ? 0 : index + 1) : event.key === backward ? (index === 0 ? last : index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
        if (target < 0) return;
        event.preventDefault();
        list[target]!.focus();
      }}
      className={`relative isolate inline-flex max-w-full items-stretch rounded-control border align-middle ${vertical ? "flex-col" : "overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"} ${disabled ? "opacity-[0.52]" : ""} ${v.group} ${className}`}
    >
      {groupSkin?.layer}
      <motion.span
        aria-hidden="true"
        data-pressed={pressed && pressed === active ? "" : undefined}
        style={{ x: highlight.x, y: highlight.y, width: highlight.width, height: highlight.height, opacity: highlight.opacity }}
        className={`pointer-events-none absolute left-0 top-0 z-0 before:absolute before:inset-[3px] before:rounded-[calc(var(--kiln-radius-control)-4px)] before:transition-colors before:duration-150 data-[pressed]:before:duration-100 ${v.highlight}`}
      />
      {segments}
      {menu ? (
        <DropdownMenu
          items={menu.items}
          align={vertical ? "start" : "end"}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          disabled={disabled}
          trigger={
            <button
              type="button"
              data-key={MENU}
              data-quiet={quiet(items.length)}
              aria-label={menu.label}
              title={menu.label}
              disabled={disabled}
              className={`${segmentBase} ${divider(items.length)} ${s.square} ${vertical ? "justify-center" : ""} ${v.chevron} transition-colors [&:active>[data-content]]:scale-100`}
            >
              <span data-content="" className="inline-flex items-center">
                <ChevronDown aria-hidden="true" strokeWidth={1.75} className={`size-4 ${reduce ? "" : "transition-transform duration-200"} ${menuOpen ? "rotate-180" : ""}`} />
              </span>
            </button>
          }
        />
      ) : null}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
