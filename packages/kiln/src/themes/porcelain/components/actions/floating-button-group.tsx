/*!
 * Kiln · Porcelain · Floating button group
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/floating-button-group/floating-button-group.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: utilities instead of the CSS module; Kiln's API (native div props, `aria-label`, `shortcut` as
 * keys); Kiln's Tooltip on every side instead of two tooltip kinds; a focus ring as well as the highlight, so focus
 * shows at AA; labels swap through Action swap's text; the shared highlight and reduced-motion helpers.
 */
"use client";

import { useEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { animate, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { isFocusVisible, rovingIndex } from "../../../../core/controls.js";
import { useTravellingHighlight } from "../../../../core/buttons.js";
import { ActionSwapText } from "./action-swap.js";
import { Tooltip, type TooltipPlacement } from "../overlays/tooltip.js";

export type FloatingButtonGroupVariant = "muted" | "floating";
export type FloatingButtonGroupSize = "sm" | "md";
export type FloatingButtonGroupOrientation = "horizontal" | "vertical";

export interface FloatingButtonGroupAction {
  type?: "action";
  /** Stable key, also passed to onAction, e.g. "undo". */
  id: string;
  /** The visible label, or the name and tooltip when only the icon shows, e.g. "Undo". */
  label: string;
  /** Before the label, e.g. <Undo2 />. */
  icon?: ReactNode;
  /** Shows only the icon, with the label in a tooltip. Wins over the group's `iconOnly`. */
  iconOnly?: boolean;
  /** Runs on press, e.g. () => undo(). */
  onSelect?: () => void;
  /** Dims it and ignores presses; arrow keys skip it. */
  disabled?: boolean;
  /** Makes it a toggle that switches a mode on, e.g. Present: sets aria-pressed and keeps a quiet tint while on. */
  pressed?: boolean;
  /** Keys shown in its tooltip, e.g. ["⌘", "Z"]. The group doesn't bind them. */
  shortcut?: string[];
  /** Other labels it can switch to, e.g. ["Copied"]. It keeps the widest one's width, so nothing moves. */
  reserveLabels?: readonly string[];
}

export interface FloatingButtonGroupSeparator {
  type: "separator";
  /** Stable key, when there are several. */
  id?: string;
}

export type FloatingButtonGroupItem = FloatingButtonGroupAction | FloatingButtonGroupSeparator;

export interface FloatingButtonGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** Actions and separators, in order. */
  items: readonly FloatingButtonGroupItem[];
  /** Names the toolbar, e.g. "Board actions". */
  "aria-label": string;
  /** Muted sits quietly on a page; Floating raises the tray with a shadow, for overlays such as a selection toolbar. */
  variant?: FloatingButtonGroupVariant;
  /** 30 or 36 px buttons. */
  size?: FloatingButtonGroupSize;
  /** Vertical stacks the buttons, for a side rail. */
  orientation?: FloatingButtonGroupOrientation;
  /** Shows every action as an icon with its label in a tooltip. An action's own `iconOnly` wins. */
  iconOnly?: boolean;
  /** Side of the tooltips. Top for a row and right for a column by default. */
  tooltipPlacement?: TooltipPlacement;
  /** Called with the action's id after its own onSelect, e.g. (id) => track(id). */
  onAction?: (id: string) => void;
}

const isAction = (item: FloatingButtonGroupItem): item is FloatingButtonGroupAction => item.type !== "separator";

const SIZES: Record<FloatingButtonGroupSize, { tray: string; item: string; square: string; round: string; rule: string }> = {
  sm: {
    tray: "gap-[3px] p-[3px] rounded-[calc(var(--kiln-radius-control)-3px)]",
    item: "h-[30px] min-w-[30px] px-2.5 text-caption",
    square: "w-[30px] px-0",
    round: "rounded-[max(2px,calc(var(--kiln-radius-control)-7px))]",
    rule: "15px",
  },
  md: {
    tray: "gap-1 p-1 rounded-control",
    item: "h-9 min-w-9 px-3 text-label",
    square: "w-9 px-0",
    round: "rounded-[max(2px,calc(var(--kiln-radius-control)-5px))]",
    rule: "18px",
  },
};

// The muted tray is a translucent tint, so it still reads on a tinted surface.
const VARIANTS: Record<FloatingButtonGroupVariant, string> = {
  muted:
    "border-[color-mix(in_srgb,var(--kiln-ink)_4%,transparent)] bg-[color-mix(in_srgb,var(--kiln-ink)_4.5%,transparent)] dark:border-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] dark:bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)]",
  floating: "border-line-soft bg-float shadow-floating",
};

/**
 * Separate soft buttons in a quiet tray. One shared highlight morphs, in place and size, to whichever button the
 * pointer or keyboard is on, fades when the pointer leaves, and settles darker while a button is pressed. Icon-only
 * buttons and shortcuts get a tooltip. It is a toolbar: Tab enters once, arrow keys move, Home and End jump to the ends.
 */
export function FloatingButtonGroup({
  items,
  variant = "muted",
  size = "md",
  orientation = "horizontal",
  iconOnly: groupIconOnly = false,
  tooltipPlacement,
  onAction,
  className = "",
  onKeyDown,
  onBlur,
  ...rest
}: FloatingButtonGroupProps) {
  const reduce = useReduceMotion();
  const tray = useRef<HTMLDivElement>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [pressing, setPressing] = useState(false);
  const [tabStop, setTabStop] = useState<string | null>(null);
  const vertical = orientation === "vertical";
  const s = SIZES[size];
  const placement = tooltipPlacement ?? (vertical ? "right" : "top");

  const actions = items.filter(isAction);
  const byId = new Map(actions.map((action) => [action.id, action]));
  const enabled = (id: string | null) => !!id && !!byId.get(id) && !byId.get(id)?.disabled;
  // The pointer wins over keyboard focus while it is in the tray; a disabled button under it hands back to focus.
  const activeId = enabled(hoverId) ? hoverId : focusId && byId.has(focusId) ? focusId : null;
  const stop = enabled(tabStop) ? tabStop : (actions.find((action) => !action.disabled)?.id ?? null);
  const highlight = useTravellingHighlight(tray, activeId, reduce, actions.map((action) => action.id).join("\u0000"), true);

  useEffect(() => {
    animate(highlight.scale, pressing && activeId ? 0.965 : 1, reduce ? { duration: 0 } : springs.snap);
  }, [activeId, pressing, reduce, highlight.scale]);

  // A native listener: React bubbles pointer events through portals, so moving onto a tooltip would not count as
  // leaving the tray and the highlight would stay behind.
  useEffect(() => {
    const root = tray.current;
    if (!root) return;
    const leave = () => {
      setHoverId(null);
      setPressing(false);
    };
    root.addEventListener("pointerleave", leave);
    return () => root.removeEventListener("pointerleave", leave);
  }, []);

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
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
      {...rest}
      ref={tray}
      role="toolbar"
      aria-orientation={orientation}
      data-variant={variant}
      onKeyDown={move}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        if (!tray.current?.contains(event.relatedTarget as Node | null)) {
          setFocusId(null);
          setPressing(false);
        }
        onBlur?.(event);
      }}
      className={`relative isolate inline-flex flex-none flex-nowrap border text-ink-muted [-webkit-tap-highlight-color:transparent] ${vertical ? "flex-col items-stretch" : "items-center"} ${s.tray} ${VARIANTS[variant]} ${className}`}
    >
      {/* Above the buttons' own fill (a pressed tint) and below their content. */}
      <motion.span
        aria-hidden="true"
        data-pressing={pressing && activeId ? "" : undefined}
        style={{ x: highlight.x, y: highlight.y, width: highlight.width, height: highlight.height, opacity: highlight.opacity, scale: highlight.scale }}
        className={`pointer-events-none absolute left-0 top-0 z-[1] bg-[color-mix(in_srgb,var(--kiln-ink)_7%,transparent)] transition-colors duration-150 data-[pressing]:bg-[color-mix(in_srgb,var(--kiln-ink)_12%,transparent)] data-[pressing]:duration-100 dark:bg-[color-mix(in_srgb,var(--kiln-ink)_9%,transparent)] dark:data-[pressing]:bg-[color-mix(in_srgb,var(--kiln-ink)_15%,transparent)] ${s.round}`}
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
        const { id, label, icon, onSelect, disabled = false, pressed, shortcut, reserveLabels } = item;
        const iconOnly = !!icon && (item.iconOnly ?? groupIconOnly);
        const button = (
          <button
            type="button"
            data-key={id}
            data-active={activeId === id ? "" : undefined}
            aria-label={iconOnly ? label : undefined}
            aria-pressed={pressed}
            aria-disabled={disabled || undefined}
            tabIndex={stop === id ? 0 : -1}
            onPointerMove={(event) => {
              if (event.pointerType === "mouse" || event.pointerType === "pen") setHoverId(id);
            }}
            onPointerDown={(event) => {
              if (disabled || event.button !== 0) return;
              setHoverId(id);
              setPressing(true);
            }}
            onPointerUp={() => setPressing(false)}
            onPointerCancel={() => setPressing(false)}
            onPointerLeave={() => setPressing(false)}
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
              if (disabled) return;
              onSelect?.();
              onAction?.(id);
            }}
            className={`inline-flex flex-none touch-manipulation select-none items-center whitespace-nowrap font-medium leading-none tracking-[-0.006em] outline-none transition-[color,background-color,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-signal data-[active]:text-ink aria-pressed:bg-[color-mix(in_srgb,var(--kiln-signal)_12%,transparent)] aria-pressed:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50 dark:aria-pressed:bg-[color-mix(in_srgb,var(--kiln-signal)_18%,transparent)] ${s.item} ${s.round} ${iconOnly ? s.square : `${icon ? "pl-2.5" : ""} ${vertical ? "w-full justify-start" : "justify-center"}`}`}
          >
            <span className={`relative z-[2] inline-flex items-center gap-1.5`}>
              {icon ? (
                <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
                  {icon}
                </span>
              ) : null}
              {iconOnly ? null : <ActionSwapText text={label} reserve={reserveLabels} align={vertical ? "start" : "center"} />}
            </span>
          </button>
        );
        if (!iconOnly && !shortcut?.length)
          return (
            <span key={id} className={`inline-flex ${vertical ? "self-stretch" : ""}`}>
              {button}
            </span>
          );
        return (
          <Tooltip key={id} content={label} shortcut={shortcut} placement={placement} className={vertical ? (iconOnly ? "self-center" : "self-stretch") : ""}>
            {button}
          </Tooltip>
        );
      })}
    </div>
  );
}
