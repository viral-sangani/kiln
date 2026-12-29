/*!
 * Kiln · Porcelain · Expandable control
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/expandable-control.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens; Kiln's names (ExpandableControl, ExpandableControlChip); the icon button is a toggle
 * (aria-pressed, the `pressed` pair), since it controls no other region; the chip's action is tied to the chip with
 * aria-controls; focus rings outside the surface; the shared reduced-motion hook and controlled-state helper.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition, type Variants } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";

type Native = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ExpandableControlProps extends Native {
  /** Always shown, e.g. <Bell />. Sized for you. */
  icon: ReactNode;
  /** Revealed beside the icon while on, and always the name, e.g. "Notifications". */
  label: string;
  /** Controlled on state, e.g. pressed={notify}. */
  pressed?: boolean;
  /** Starting on state when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state, e.g. setNotify. */
  onPressedChange?: (pressed: boolean) => void;
}

export interface ExpandableControlChipProps extends Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The chip's text; pressing it reveals the action, e.g. "React". */
  label: string;
  /** The revealed action's icon, e.g. <X />. */
  actionIcon: ReactNode;
  /** Names the revealed action, e.g. "Remove React". */
  actionLabel: string;
  /** Runs when the revealed action is pressed, e.g. () => removeTag("react"). */
  onAction?: () => void;
  /** Hides the action again and puts focus back on the chip once it runs. */
  collapseOnAction?: boolean;
  /** Controlled revealed state. */
  expanded?: boolean;
  /** Starting revealed state when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called with the new revealed state, e.g. setOpen. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Disables the chip and its action. */
  disabled?: boolean;
}

// A soft spring keeps the surface's identity while its footprint changes.
const CONTINUITY: Transition = { type: "spring", stiffness: 220, damping: 17, mass: 0.85 };
const REVEAL: Variants = {
  hidden: { opacity: 0, filter: "blur(4px)" },
  visible: { opacity: 1, filter: "blur(0px)" },
  exit: { opacity: 0, filter: "blur(4px)" },
};
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

/**
 * A round icon toggle that grows to show its label while it is on, e.g. notifications on and off, so a toolbar stays
 * compact until something is switched on. The label is always its name; aria-pressed carries the state.
 */
export function ExpandableControl({ icon, label, pressed, defaultPressed = false, onPressedChange, onClick, disabled, type = "button", className = "", style, ...rest }: ExpandableControlProps) {
  const reduce = useReduceMotion();
  const [on, setOn] = useControllableState(pressed, defaultPressed, onPressedChange);
  const buttonSkin = useSkin("button", on ? "primary" : "secondary", disabled);
  const transition = reduce ? { duration: 0 } : CONTINUITY;

  return (
    <motion.span layout transition={transition} className="inline-flex">
      <motion.button
        {...buttonSkin?.host}
        {...rest}
        layout
        type={type}
        aria-label={label}
        aria-pressed={on}
        disabled={disabled}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOn(!on);
        }}
        whileTap={reduce || disabled ? undefined : { scale: 0.97 }}
        transition={transition}
        style={{ ...style, borderRadius: 9999 }}
        className={`relative inline-flex h-11 min-w-11 items-center overflow-hidden border p-1 text-body font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${on ? "border-transparent bg-contrast text-on-contrast" : "border-line bg-panel text-ink hover:bg-[color-mix(in_srgb,var(--kiln-ink)_5%,var(--kiln-panel))] dark:bg-float"} ${ring} ${className}`}
      >
        {buttonSkin?.layer}
        <motion.span layout="position" aria-hidden="true" transition={transition} className="grid size-9 shrink-0 place-items-center [&_svg]:size-4">
          {icon}
        </motion.span>
        <AnimatePresence mode="popLayout" initial={false}>
          {on ? (
            <motion.span
              key="label"
              layout
              aria-hidden="true"
              variants={REVEAL}
              initial={reduce ? { opacity: 0 } : "hidden"}
              animate={reduce ? { opacity: 1 } : "visible"}
              exit={reduce ? { opacity: 0 } : "exit"}
              transition={transition}
              className="relative inline-flex w-max items-center whitespace-nowrap pe-3"
            >
              {label}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </motion.button>
    </motion.span>
  );
}

/**
 * A chip whose press reveals one action beside its text, such as removing a tag or editing a filter, so a row of
 * chips stays clean until one is chosen. The chip reports aria-expanded for the action it reveals.
 */
export function ExpandableControlChip({
  label,
  actionIcon,
  actionLabel,
  onAction,
  collapseOnAction = true,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  disabled = false,
  className = "",
  style,
  ...rest
}: ExpandableControlChipProps) {
  const groupSkin = useSkin("group", "control");
  const reduce = useReduceMotion();
  const actionId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useControllableState(expanded, defaultExpanded, onExpandedChange);
  const transition = reduce ? { duration: 0 } : CONTINUITY;

  return (
    <motion.span layout transition={transition} className="inline-flex">
      <motion.div
        {...groupSkin?.host}
        {...rest}
        layout
        transition={transition}
        style={{ ...style, borderRadius: 9999 }}
        className={`inline-flex h-10 items-center overflow-hidden border border-line bg-panel text-body text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-page dark:bg-float ${disabled ? "opacity-[0.45]" : ""} ${className}`}
      >
        {groupSkin?.layer}
        <motion.button
          ref={trigger}
          layout="position"
          type="button"
          aria-expanded={open}
          aria-controls={actionId}
          disabled={disabled}
          onClick={() => setOpen(!open)}
          transition={transition}
          className={`h-full whitespace-nowrap ps-3.5 font-medium outline-none disabled:pointer-events-none ${open ? "pe-1" : "pe-3.5"}`}
        >
          {label}
        </motion.button>
        <motion.span
          variants={REVEAL}
          aria-hidden={!open}
          initial={false}
          animate={reduce ? { opacity: open ? 1 : 0 } : open ? "visible" : "hidden"}
          transition={transition}
          className={`relative inline-flex h-10 shrink-0 items-center overflow-hidden ${open ? "w-9" : "w-0"}`}
        >
          <motion.button
            id={actionId}
            type="button"
            aria-label={actionLabel}
            disabled={disabled || !open}
            onClick={() => {
              onAction?.();
              if (collapseOnAction) {
                setOpen(false);
                trigger.current?.focus();
              }
            }}
            whileTap={reduce || disabled ? undefined : { scale: 0.94 }}
            transition={transition}
            className="me-1 flex size-7 shrink-0 items-center justify-center rounded-full text-ink-muted outline-none transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--kiln-ink)_7%,transparent)] hover:text-ink disabled:pointer-events-none [&_svg]:size-3.5"
          >
            <span aria-hidden="true" className="grid place-items-center">
              {actionIcon}
            </span>
          </motion.button>
        </motion.span>
      </motion.div>
    </motion.span>
  );
}
