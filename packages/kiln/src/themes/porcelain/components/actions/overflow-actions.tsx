/*!
 * Kiln · Porcelain · Overflow actions
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/overflow-actions.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Kiln's Button and Icon button on a sunken track; a named group; the toggle's name stays put and
 * aria-expanded carries the state; Escape folds the extras and focus never strands on a button that leaves; the
 * shared controllable state; Kiln's motion tokens and reduced-motion hook, with instant exits.
 */
"use client";

import { useEffect, useId, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion, type Transition } from "motion/react";
import { MoreHorizontal, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";

export type OverflowActionsSize = "sm" | "md";

export interface OverflowActionsItem {
  /** Unique key, e.g. "duplicate". */
  id: string;
  /** The button's text, e.g. "Duplicate". */
  label: string;
  /** A glyph before the label, e.g. `<Copy />`. */
  icon?: ReactNode;
  /** Runs when it is pressed, before the group's `onAction`. */
  onClick?: () => void;
  /** Greys the button out. */
  disabled?: boolean;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "role" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface OverflowActionsProps extends NativeDiv {
  /** Actions that always show, e.g. Edit and Share. */
  primaryActions: OverflowActionsItem[];
  /** Extra actions that slide out beside them when the toggle opens, e.g. Duplicate, Move and Archive. */
  overflowActions: OverflowActionsItem[];
  /** Whether the extras show, when you control it. */
  expanded?: boolean;
  /** Whether the extras show at first when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** Called with true when the extras open and false when they fold. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Called with the item after its own `onClick`. */
  onAction?: (item: OverflowActionsItem) => void;
  /** Folds the extras after any action runs. Default false. */
  collapseOnAction?: boolean;
  /** 32 or 36 px buttons. Default md. */
  size?: OverflowActionsSize;
  /** Names the toggle, e.g. "More actions". Its open state is read from aria-expanded. */
  toggleLabel?: string;
  /** Names the group, e.g. "Document actions". */
  "aria-label"?: string;
}

// Softer than the kit's springs, so the extras stay attached to the toggle as they come and go.
const SHELL: Transition = { type: "spring", stiffness: 260, damping: 24, mass: 0.85 };

const SIZES: Record<OverflowActionsSize, { track: string; gap: string; button: "sm" | "md" }> = {
  sm: { track: "gap-1 p-1", gap: "gap-1", button: "sm" },
  md: { track: "gap-1.5 p-1", gap: "gap-1.5", button: "md" },
};

/**
 * A row of the actions people use most, with a toggle that slides the rest out beside them in place, instead of
 * hiding them in a menu.
 */
export function OverflowActions({
  primaryActions,
  overflowActions,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  onAction,
  collapseOnAction = false,
  size = "md",
  toggleLabel = "More actions",
  className = "",
  onKeyDown,
  ref,
  ...rest
}: OverflowActionsProps) {
  const reduce = useReduceMotion();
  const extrasId = useId();
  const group = useId();
  const [open, setOpen] = useControllableState(expanded, defaultExpanded, onExpandedChange);
  const toggle = useRef<HTMLButtonElement>(null);
  const extras = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const s = SIZES[size];
  const transition = reduce ? { duration: 0 } : SHELL;

  // A track wider than its container scrolls; the toggle at its end stays in view as the extras open.
  useEffect(() => {
    const el = track.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: open ? el.scrollWidth : 0, behavior: reduce ? "auto" : "smooth" });
  }, [open, reduce]);

  // Focus inside the extras would be lost as they leave, so it goes to the toggle first.
  const fold = () => {
    if (extras.current?.contains(document.activeElement)) toggle.current?.focus();
    setOpen(false);
  };

  const run = (item: OverflowActionsItem) => {
    item.onClick?.();
    onAction?.(item);
    if (collapseOnAction) fold();
  };

  const onGroupKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Escape" || !open) return;
    event.preventDefault();
    fold();
  };

  const action = (item: OverflowActionsItem) => (
    <Button
      variant="secondary"
      shape="pill"
      size={s.button}
      leadingIcon={item.icon}
      disabled={item.disabled}
      onClick={() => run(item)}
      className="dark:bg-panel"
    >
      {item.label}
    </Button>
  );

  return (
    <LayoutGroup id={group}>
      <motion.div
        {...rest}
        ref={(node: HTMLDivElement | null) => {
          track.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        role="group"
        layout
        layoutScroll
        transition={transition}
        onKeyDown={onGroupKeyDown}
        className={`relative inline-flex max-w-full items-center overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-full bg-inset [scrollbar-width:none] shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] ${s.track} ${className}`}
      >
        <motion.div layout="position" transition={transition} className={`inline-flex items-center ${s.gap}`}>
          {primaryActions.map((item) => (
            <motion.span key={item.id} layout="position" transition={transition} className="inline-flex shrink-0">
              {action(item)}
            </motion.span>
          ))}
        </motion.div>

        <AnimatePresence mode="popLayout" initial={false}>
          {open && (
            <motion.div key="extras" ref={extras} id={extrasId} layout transition={transition} className={`relative inline-flex w-max items-center ${s.gap}`}>
              {overflowActions.map((item) => (
                <motion.span
                  key={item.id}
                  layout="position"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, filter: "blur(4px)", transition: { duration: durations.fast, ease: easings.out } }}
                  transition={reduce ? { duration: 0 } : { ...SHELL, opacity: { duration: durations.base }, filter: { duration: durations.base } }}
                  className="inline-flex shrink-0"
                >
                  {action(item)}
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.span layout="position" transition={transition} className="inline-flex shrink-0">
          <IconButton
            ref={toggle}
            variant="solid"
            size={s.button}
            aria-label={toggleLabel}
            aria-expanded={open}
            aria-controls={open ? extrasId : undefined}
            title={toggleLabel}
            onClick={() => (open ? fold() : setOpen(true))}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={open ? "close" : "open"}
                initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: open ? -45 : 45, filter: "blur(3px)" }}
                animate={{ opacity: 1, rotate: 0, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, filter: "blur(3px)" }}
                transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
                className="inline-grid place-items-center"
              >
                {open ? <X /> : <MoreHorizontal />}
              </motion.span>
            </AnimatePresence>
          </IconButton>
        </motion.span>
      </motion.div>
    </LayoutGroup>
  );
}
