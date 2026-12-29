/*!
 * Kiln · Porcelain · Toolbar
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/floating-button-group/floating-button-group.tsx
 * and registry/components/expanding-button-group/expanding-button-group.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/expandable-action-bar.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License.
 * Changed for Kiln: one toolbar in place of Kiln's Action bar, Expanding button group and Floating button group, with
 * how labels show as `reveal`; utilities instead of CSS modules; a toolbar with roving focus that follows the writing
 * direction; one highlight that travels between buttons; an action can confirm in place with a past-tense word and a
 * drawn check, spoken in a live region; shortcuts as Kbd with aria-keyshortcuts and counts as Badge; on touch, the first
 * tap reveals a hidden label and the second acts; Kiln's springs and reduced-motion hook.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { isFocusVisible, rovingIndex } from "../../../../core/controls.js";
import { ariaKeyShortcuts } from "../../../../core/menus.js";
import { usePressOutside } from "../../../../core/gestures.js";
import { DrawnCheck, isThenable, useTravellingHighlight } from "../../../../core/buttons.js";
import { ActionSwapText } from "./action-swap.js";
import { Tooltip } from "../overlays/tooltip.js";
import { KbdCombo } from "../data-display/kbd.js";
import { Badge } from "../feedback/badge.js";

/**
 * How labels show. "always": every label shows, and an icon-only action names itself in a tooltip. "hover": icons at
 * rest, and every label slides out while the pointer or keyboard is in the bar. "one": one label at a time, the one
 * pointed at or focused, falling back to `restingId`.
 */
export type ToolbarReveal = "always" | "hover" | "one";
export type ToolbarVariant = "muted" | "outline" | "floating";
export type ToolbarShape = "pill" | "rounded";
export type ToolbarSize = "sm" | "md";
export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarSide = "top" | "right" | "bottom" | "left";
export type ToolbarTone = "neutral" | "danger";

export interface ToolbarAction {
  type?: "action";
  /** Stable key, also passed to `onAction`, e.g. "archive". */
  id: string;
  /** The action's name, and its visible label whenever labels show, e.g. "Archive". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Archive />`. An action without one always shows its label. */
  icon?: ReactNode;
  /** Shows only the icon, with the label in a tooltip, when `reveal` is "always". Wins over the bar's `iconOnly`. */
  iconOnly?: boolean;
  /** Runs on press, e.g. `() => archive(id)`. A promise keeps the action busy until it settles; returning false, or
   *  rejecting, skips the confirmation. */
  onSelect?: () => void | boolean | PromiseLike<void | boolean>;
  /** A past-tense word shown in place once it ran, e.g. "Archived"; the icon draws a check and the word is spoken.
   *  Leave it out for actions that open something. */
  doneLabel?: string;
  /** Danger tints the action red while it is pointed at or showing its label, e.g. for Delete. */
  tone?: ToolbarTone;
  /** Dims it and ignores presses; the arrow keys skip it. */
  disabled?: boolean;
  /** Makes it a toggle that reports aria-pressed and keeps a quiet tint while on, e.g. the tool in use. */
  pressed?: boolean;
  /** A small count on the action, e.g. 3. It sits on the corner while the label is hidden. */
  badge?: ReactNode;
  /** Its keyboard shortcut, e.g. ["⌘", "Z"]: shown in the tooltip, or after the label on wider screens. The bar
   *  doesn't bind it. */
  shortcut?: string[];
  /** Other labels you will switch it to, e.g. ["Copied"]. It keeps the widest one's width, so nothing moves. */
  reserveLabels?: readonly string[];
}

export interface ToolbarSeparator {
  type: "separator";
  /** Stable key, when there are several. */
  id?: string;
}

export type ToolbarItem = ToolbarAction | ToolbarSeparator;

export interface ToolbarProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** Actions and separators, in order. */
  items: readonly ToolbarItem[];
  /** Names the toolbar, e.g. "Recipe actions". */
  "aria-label": string;
  /** How labels show: all of them, all on hover or focus, or one at a time. Default "always". */
  reveal?: ToolbarReveal;
  /** Muted is a quiet tray on a page, Outline a bordered panel, Floating a raised bar over content. Default muted. */
  variant?: ToolbarVariant;
  /** Pill is fully round; Rounded keeps soft corners. Default pill. */
  shape?: ToolbarShape;
  /** 32 or 36 px buttons, as Button's sm and md. Default md. */
  size?: ToolbarSize;
  /** Vertical stacks the actions, for a side rail. Default horizontal. */
  orientation?: ToolbarOrientation;
  /** With `reveal="always"`, shows every action with an icon as the icon alone, its label in a tooltip. */
  iconOnly?: boolean;
  /** Side of the tooltips. Top for a row and right for a column by default. */
  tooltipSide?: ToolbarSide;
  /** With `reveal="one"`, the action whose label shows at rest, e.g. "reply". The first enabled one by default. */
  restingId?: string;
  /** With `reveal="hover"`, whether the labels show, when you control it. */
  expanded?: boolean;
  /** With `reveal="hover"`, whether the labels show at first when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** With `reveal="hover"`, called with true when the labels slide out and false when they fold. */
  onExpandedChange?: (expanded: boolean) => void;
  /** With `reveal="hover"`, opens when a hovering pointer rests on the bar. Default true. */
  expandOnHover?: boolean;
  /** With `reveal="hover"`, opens when keyboard focus moves into the bar. Default true. */
  expandOnFocus?: boolean;
  /** With `reveal="hover"`, how long it waits before folding after the pointer or focus leaves, in ms. Default 90. */
  collapseDelay?: number;
  /** Called with the action's id when it is pressed, after its own `onSelect` starts, e.g. `(id) => track(id)`. */
  onAction?: (id: string) => void;
  /** How long a `doneLabel` stays, in ms. Default 1400. */
  confirmDuration?: number;
}

const isAction = (item: ToolbarItem): item is ToolbarAction => item.type !== "separator";

/** Pixels the pointer must travel into a neighbour before a "one" label moves to it, so a boundary never flickers. */
const HYSTERESIS = 4;

const SIZES: Record<ToolbarSize, { tray: string; item: string; text: string; rule: string; rounded: string; trayRounded: string }> = {
  sm: {
    tray: "gap-0.5 p-[3px]",
    item: "h-8 min-w-8 px-2",
    text: "text-label",
    rule: "16px",
    rounded: "rounded-[max(2px,calc(var(--kiln-radius-control-sm)-3px))]",
    trayRounded: "rounded-control-sm",
  },
  md: {
    tray: "gap-1 p-1",
    item: "h-9 min-w-9 px-2.5",
    text: "text-body",
    rule: "18px",
    rounded: "rounded-[max(2px,calc(var(--kiln-radius-control)-4px))]",
    trayRounded: "rounded-control",
  },
};

// The muted tray is a translucent tint, so it still reads on a tinted surface.
const VARIANTS: Record<ToolbarVariant, string> = {
  muted:
    "border-[color-mix(in_srgb,var(--kiln-ink)_4%,transparent)] bg-[color-mix(in_srgb,var(--kiln-ink)_4.5%,transparent)] dark:border-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] dark:bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)]",
  outline: "border-line-soft bg-panel dark:border-line dark:bg-float",
  floating: "border-line-soft bg-float shadow-floating",
};

const iconIn = { opacity: 0, scale: 0.55, filter: "blur(2px)" };
const iconOut = { ...iconIn, transition: { duration: durations.fast, ease: easings.out } };
const settled = { opacity: 1, scale: 1, filter: "blur(0px)" };
const instant = { duration: 0 };

/**
 * A row (or column) of related actions with one tab stop, arrow keys between them and one soft highlight that travels
 * to whichever the pointer or keyboard is on. Labels can always show, slide out together on hover, or show one at a
 * time; an action can be a toggle, carry a count, or confirm in place ("Archived") with a drawn check.
 */
export function Toolbar({
  items,
  reveal = "always",
  variant = "muted",
  shape = "pill",
  size = "md",
  orientation = "horizontal",
  iconOnly: barIconOnly = false,
  tooltipSide,
  restingId,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  expandOnHover = true,
  expandOnFocus = true,
  collapseDelay = 90,
  onAction,
  confirmDuration = 1400,
  className = "",
  ref,
  onKeyDown,
  onFocus,
  onBlur,
  onPointerEnter,
  ...rest
}: ToolbarProps) {
  const groupSkin = useSkin("group", "control");
  const reduce = useReduceMotion();
  const tray = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(tray, ref);
  const vertical = orientation === "vertical";
  const s = SIZES[size];
  const side = tooltipSide ?? (vertical ? "right" : "top");

  const [open, setOpen] = useControllableState(expanded, defaultExpanded, onExpandedChange);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [tabStop, setTabStop] = useState<string | null>(null);
  // A finger has no hover: the action (or, for "hover", the bar) its first tap revealed.
  const [touchId, setTouchId] = useState<string | null>(null);
  const [pressing, setPressing] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const press = useRef<{ id: string; kind: string } | null>(null);
  const foldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef<string | null>(null);
  const mounted = useRef(true);
  const spoken = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (foldTimer.current) clearTimeout(foldTimer.current);
      if (doneTimer.current) clearTimeout(doneTimer.current);
    };
  }, []);

  const actions = items.filter(isAction);
  const byId = new Map(actions.map((action) => [action.id, action]));
  const enabled = (id: string | null): id is string => !!id && !!byId.get(id) && !byId.get(id)?.disabled;
  const firstEnabled = actions.find((action) => !action.disabled)?.id ?? null;
  const stop = enabled(tabStop) ? tabStop : firstEnabled;
  const resting = restingId && byId.has(restingId) ? restingId : firstEnabled;
  // "one": the label that shows. Pointer, then a fresh confirmation, then the keyboard, then a tap, then the rest.
  const expandedId = reveal !== "one" ? null : ([hoverId, done, focusId, touchId].find((id) => id && byId.has(id)) ?? resting);
  const lit = (reveal === "one" ? expandedId : enabled(hoverId) ? hoverId : focusId && byId.has(focusId) ? focusId : null) ?? null;
  // Danger and done actions paint their own fill, so the shared highlight steps aside for them.
  const litAction = lit ? byId.get(lit) : undefined;
  const highlightId = litAction && litAction.tone !== "danger" && done !== lit && !litAction.disabled ? lit : null;
  const highlight = useTravellingHighlight(tray, highlightId, reduce, actions.map((action) => action.id).join("\u0000"), true);

  useEffect(() => {
    animate(highlight.scale, pressing && highlightId ? 0.965 : 1, reduce ? instant : springs.snap);
  }, [highlightId, pressing, reduce, highlight.scale]);

  const clearFold = useCallback(() => {
    if (foldTimer.current) clearTimeout(foldTimer.current);
    foldTimer.current = null;
  }, []);
  const unfold = useCallback(() => {
    clearFold();
    setOpen(true);
  }, [clearFold, setOpen]);
  const fold = useCallback(
    (delay = collapseDelay) => {
      clearFold();
      const close = () => {
        setOpen(false);
        setTouchId(null);
      };
      if (delay <= 0) close();
      else foldTimer.current = setTimeout(close, delay);
    },
    [clearFold, collapseDelay, setOpen],
  );

  // A native listener: React bubbles pointer events through portals, so moving onto a tooltip would not count as
  // leaving the bar and the highlight would stay behind.
  useEffect(() => {
    const root = tray.current;
    if (!root) return;
    const leave = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "touch") return;
      setHoverId(null);
      setPressing(false);
      if (reveal === "hover" && expandOnHover && !root.contains(document.activeElement)) fold();
    };
    root.addEventListener("pointerleave", leave);
    return () => root.removeEventListener("pointerleave", leave);
  }, [reveal, expandOnHover, fold]);

  // A tap outside hides what a first tap revealed.
  usePressOutside(touchId !== null, tray, () => {
    setTouchId(null);
    if (reveal === "hover") fold(0);
  });
  // A fold from outside takes the tap's arm with it, so the next tap reveals again instead of acting unseen.
  useEffect(() => {
    if (reveal === "hover" && !open) setTouchId(null);
  }, [open, reveal]);

  const confirm = useCallback(
    (item: ToolbarAction) => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
      spoken.current += 1;
      doneRef.current = item.id;
      setDone(item.id);
      // A zero-width space alternates, so the same word is announced again on a repeat.
      setAnnouncement(`${item.doneLabel}${spoken.current % 2 ? "" : "\u200b"}`);
      doneTimer.current = setTimeout(() => {
        doneRef.current = null;
        setDone(null);
      }, confirmDuration);
    },
    [confirmDuration],
  );

  const activate = async (item: ToolbarAction) => {
    if (item.disabled || busy === item.id || doneRef.current === item.id) return;
    let result: void | boolean;
    try {
      const pending = item.onSelect?.();
      onAction?.(item.id);
      if (isThenable(pending)) {
        setBusy(item.id);
        result = (await pending) as void | boolean;
      } else result = pending;
    } catch {
      result = false;
    } finally {
      if (mounted.current) setBusy((current) => (current === item.id ? null : current));
    }
    if (!mounted.current || result === false || !item.doneLabel) return;
    confirm(item);
  };

  const labelShown = (item: ToolbarAction) => {
    if (!item.icon) return true;
    if (reveal === "hover") return open;
    if (reveal === "one") return expandedId === item.id;
    return !(item.iconOnly ?? barIconOnly);
  };

  const onBarKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && reveal === "hover" && open) {
      event.preventDefault();
      fold(0);
      return;
    }
    const along = vertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    if (!along.includes(event.key) && event.key !== "Home" && event.key !== "End") return;
    const all = Array.from(tray.current?.querySelectorAll<HTMLButtonElement>("[data-key]") ?? []);
    const index = all.findIndex((node) => node === document.activeElement);
    if (index < 0) return;
    const rtl = !vertical && getComputedStyle(tray.current!).direction === "rtl";
    const key = rtl && event.key === "ArrowLeft" ? "ArrowRight" : rtl && event.key === "ArrowRight" ? "ArrowLeft" : event.key;
    const next = rovingIndex(key, index, all.length, (i) => all[i]!.getAttribute("aria-disabled") !== "true");
    event.preventDefault();
    if (next < 0) return;
    // The keyboard takes the highlight back until the pointer moves again.
    setHoverId(null);
    all[next]!.focus();
  };

  return (
    <div
      {...groupSkin?.host}
      {...rest}
      ref={merged}
      role="toolbar"
      aria-orientation={orientation}
      data-variant={variant}
      data-reveal={reveal}
      onKeyDown={onBarKeyDown}
      onPointerEnter={(event: PointerEvent<HTMLDivElement>) => {
        onPointerEnter?.(event);
        if (reveal === "hover" && expandOnHover && event.pointerType === "mouse") unfold();
      }}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        if (reveal === "hover" && expandOnFocus && isFocusVisible(event.target)) unfold();
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        if (tray.current?.contains(event.relatedTarget as Node | null)) return;
        setFocusId(null);
        setPressing(false);
        setTouchId(null);
        if (reveal === "hover" && expandOnFocus) fold();
      }}
      className={`relative isolate inline-flex max-w-full flex-none flex-nowrap border text-ink-muted [-webkit-tap-highlight-color:transparent] ${
        vertical ? "flex-col items-stretch" : "items-center overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      } ${s.tray} ${shape === "pill" ? "rounded-full" : s.trayRounded} ${VARIANTS[variant]} ${className}`}
    >
      {groupSkin?.layer}
      {/* Above the buttons' own fill (a pressed tint) and below their content. */}
      <motion.span
        aria-hidden="true"
        data-pressing={pressing && highlightId ? "" : undefined}
        style={{ x: highlight.x, y: highlight.y, width: highlight.width, height: highlight.height, opacity: highlight.opacity, scale: highlight.scale }}
        className={`pointer-events-none absolute left-0 top-0 z-[1] bg-[color-mix(in_srgb,var(--kiln-ink)_7%,transparent)] transition-colors duration-150 data-[pressing]:bg-[color-mix(in_srgb,var(--kiln-ink)_12%,transparent)] dark:bg-[color-mix(in_srgb,var(--kiln-ink)_9%,transparent)] dark:data-[pressing]:bg-[color-mix(in_srgb,var(--kiln-ink)_15%,transparent)] ${shape === "pill" ? "rounded-full" : s.rounded}`}
      />
      {items.map((item, position) => {
        if (!isAction(item))
          return (
            <span
              key={item.id ?? `separator-${position}`}
              role="separator"
              aria-orientation={vertical ? "horizontal" : "vertical"}
              style={vertical ? { width: s.rule } : { height: s.rule }}
              className={`flex-none self-center rounded-full bg-[color-mix(in_srgb,var(--kiln-ink)_14%,transparent)] ${vertical ? "my-0.5 h-px" : "mx-0.5 w-px"}`}
            />
          );
        const { id, label, icon, disabled = false, pressed, shortcut, badge, doneLabel, reserveLabels } = item;
        const shown = labelShown(item);
        const isDone = done === id && !!doneLabel;
        const isBusy = busy === id;
        const danger = item.tone === "danger";
        const isLit = lit === id && !disabled;
        const word = isDone ? doneLabel! : label;
        const reserve = [label, ...(doneLabel ? [doneLabel] : []), ...(reserveLabels ?? [])];
        const fill = danger && (isLit || isDone) ? "bg-critical-wash text-critical-ink" : isDone ? "bg-positive-wash text-ink [&_[data-icon]]:text-positive-ink" : "";
        const hasBadge = badge !== undefined && badge !== null && badge !== false;
        const tooltip = reveal === "always" && (!shown || (shortcut && shortcut.length > 0));

        const button = (
          <button
            type="button"
            data-key={id}
            data-state={isDone ? "done" : "idle"}
            data-active={isLit ? "" : undefined}
            data-tone={item.tone ?? "neutral"}
            aria-pressed={pressed}
            aria-disabled={disabled || undefined}
            aria-busy={isBusy || undefined}
            aria-keyshortcuts={shortcut?.length ? ariaKeyShortcuts(shortcut) : undefined}
            tabIndex={stop === id ? 0 : -1}
            onPointerMove={(event) => {
              if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
              if (hoverId === id) return;
              // In "one", widths change under a resting pointer: only a pointer well inside takes the label over.
              if (reveal === "one" && hoverId) {
                const box = event.currentTarget.getBoundingClientRect();
                if (box.width > HYSTERESIS * 2 && (event.clientX < box.left + HYSTERESIS || event.clientX > box.right - HYSTERESIS)) return;
              }
              clearFold();
              setHoverId(id);
            }}
            onPointerDown={(event) => {
              press.current = { id, kind: event.pointerType || "mouse" };
              if (disabled || event.button !== 0) return;
              if (event.pointerType !== "touch") setHoverId(id);
              setPressing(true);
            }}
            onPointerUp={() => setPressing(false)}
            onPointerCancel={() => {
              press.current = null;
              setPressing(false);
            }}
            onKeyDown={(event) => {
              if ((event.key === "Enter" || event.key === " ") && !event.repeat && !disabled) setPressing(true);
            }}
            onKeyUp={(event) => {
              if (event.key === "Enter" || event.key === " ") setPressing(false);
            }}
            onFocus={(event) => {
              setTabStop(id);
              setFocusId(isFocusVisible(event.currentTarget) ? id : null);
            }}
            onClick={() => {
              const last = press.current;
              press.current = null;
              setPressing(false);
              if (disabled) return;
              // A finger's first tap shows what a hover would have; the second acts.
              if (last?.kind === "touch" && last.id === id) {
                if (reveal === "hover" && !open && expandOnHover) {
                  setTouchId(id);
                  unfold();
                  return;
                }
                if (reveal === "one" && expandedId !== id) {
                  setTouchId(id);
                  return;
                }
              }
              void activate(item);
            }}
            className={`relative inline-flex flex-none touch-manipulation select-none items-center whitespace-nowrap font-medium leading-none tracking-[-0.006em] outline-none transition-[color,background-color,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-signal data-[active]:text-ink aria-busy:cursor-progress aria-pressed:bg-[color-mix(in_srgb,var(--kiln-signal)_12%,transparent)] aria-pressed:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50 dark:aria-pressed:bg-[color-mix(in_srgb,var(--kiln-signal)_18%,transparent)] ${s.item} ${s.text} ${
              shape === "pill" ? "rounded-full" : s.rounded
            } ${icon ? "" : "px-3"} ${vertical ? "w-full justify-start" : "justify-center"} ${fill} ${
              reduce || disabled ? "" : "[&:active_[data-icon]]:scale-[0.86]"
            }`}
          >
            {/* The name: the label, never the word it swaps to, and the count when there is one. */}
            <span className="sr-only">
              {label}
              {hasBadge ? <>, {badge}</> : null}
            </span>
            {icon ? (
              <motion.span
                data-icon=""
                aria-hidden="true"
                className="relative z-[2] grid size-4 flex-none place-items-center transition-transform duration-150"
                animate={isBusy && !reduce ? { opacity: [1, 0.45, 1] } : { opacity: isBusy ? 0.6 : 1 }}
                transition={isBusy && !reduce ? { duration: 1.1, ease: easings.inOut, repeat: Infinity } : { duration: durations.fast }}
              >
                <AnimatePresence initial={false}>
                  <motion.span
                    key={isDone ? "done" : "icon"}
                    className="grid size-full place-items-center [grid-area:1/1] [&_svg]:size-4"
                    initial={reduce ? { opacity: 0 } : iconIn}
                    animate={settled}
                    exit={reduce ? { opacity: 0, transition: instant } : iconOut}
                    transition={reduce ? instant : springs.snap}
                  >
                    {isDone ? <DrawnCheck reduced={reduce} size={16} delay={0.06} /> : icon}
                  </motion.span>
                </AnimatePresence>
              </motion.span>
            ) : null}
            {/* Folded to zero width, not removed, so the row's geometry can animate. */}
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ width: shown ? "auto" : 0, opacity: shown ? 1 : 0 }}
              transition={reduce ? instant : springs.glide}
              className="relative z-[2] inline-flex items-center overflow-hidden whitespace-nowrap"
            >
              <span className={`inline-flex items-center ${icon ? "ps-1.5 pe-1" : ""}`}>
                <ActionSwapText text={word} reserve={reserve} align={vertical ? "start" : "center"} />
                {reveal !== "always" && shortcut && shortcut.length > 0 && (
                  <span className="hidden sm:inline-flex">
                    <KbdCombo keys={shortcut} className="ms-2" />
                  </span>
                )}
                {hasBadge && shown && (
                  <Badge tone="danger" variant="solid" size="sm" className="ms-1.5">
                    {badge}
                  </Badge>
                )}
              </span>
            </motion.span>
            {hasBadge && !shown && (
              <Badge aria-hidden tone="danger" variant="solid" size="sm" className="absolute -end-0.5 -top-0.5 z-[2] min-w-[18px] justify-center px-1">
                {badge}
              </Badge>
            )}
          </button>
        );
        if (!tooltip)
          return (
            <span key={id} className={`inline-flex ${vertical ? "self-stretch" : ""}`}>
              {button}
            </span>
          );
        return (
          <Tooltip key={id} content={label} shortcut={shortcut} side={side} className={vertical ? (shown ? "self-stretch" : "self-center") : ""}>
            {button}
          </Tooltip>
        );
      })}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
