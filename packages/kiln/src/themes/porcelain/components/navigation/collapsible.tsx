/*!
 * Kiln · Porcelain · Collapsible
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/collapsible.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities; the shared controllable state (src/core/state.ts); the content eases its real
 * height (as Kiln's other folds do) instead of projecting a scale, and is hidden once folded, so nothing in it stays
 * focusable or findable; a `size` for the default trigger; Kiln's motion tokens and reduced-motion hook (it folds at
 * once then).
 */
"use client";

import {
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";

export interface CollapsibleState {
  /** Whether the content is shown. */
  open: boolean;
  /** Whether toggles are ignored. */
  disabled: boolean;
  /** Opens or closes it. */
  setOpen: (open: boolean) => void;
  /** Flips it. */
  toggle: () => void;
}

interface CollapsibleContextValue extends CollapsibleState {
  reduce: boolean;
  contentId: string;
  triggerId: string;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

const CollapsibleContext = createContext<CollapsibleContextValue | null>(null);

function useCollapsibleContext(part: string) {
  const context = useContext(CollapsibleContext);
  if (!context) throw new Error(`${part} must be used inside <Collapsible>.`);
  return context;
}

/** The open state and its actions, for a custom part inside a Collapsible, e.g. a "Show less" link at the bottom of the content. */
export function useCollapsible(): CollapsibleState {
  const { open, disabled, setOpen, toggle } = useCollapsibleContext("useCollapsible");
  return { open, disabled, setOpen, toggle };
}

function assign<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
}

export interface CollapsibleProps extends Omit<ComponentProps<"div">, "ref"> {
  /** Whether the content is shown, for controlled use. */
  open?: boolean;
  /** Whether the content starts shown, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the new state when the trigger (or `useCollapsible`) opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Ignores toggles, so the content stays as it is, e.g. while a section is saving. */
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * One section that shows and hides its content: "Show 3 more", advanced settings, a sidebar group. Put a
 * CollapsibleTrigger and a CollapsibleContent inside; for several sections that work together, use Accordion.
 */
export function Collapsible({ open: openProp, defaultOpen = false, onOpenChange, disabled = false, className = "", children, ...rest }: CollapsibleProps) {
  const [open, setOwnOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const reduce = useReduceMotion();
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const latest = useRef({ open, disabled });
  useLayoutEffect(() => {
    latest.current = { open, disabled };
  });
  const setOpen = useCallback(
    (next: boolean) => {
      if (!latest.current.disabled) setOwnOpen(next);
    },
    [setOwnOpen],
  );
  const toggle = useCallback(() => setOpen(!latest.current.open), [setOpen]);
  const context = useMemo<CollapsibleContextValue>(
    () => ({ open, disabled, reduce, contentId: `${id}-content`, triggerId: `${id}-trigger`, triggerRef, setOpen, toggle }),
    [open, disabled, reduce, id, setOpen, toggle],
  );

  return (
    <CollapsibleContext.Provider value={context}>
      <div {...rest} data-slot="collapsible" data-state={open ? "open" : "closed"} data-disabled={disabled || undefined} className={`relative w-full min-w-0 ${className}`}>
        {children}
      </div>
    </CollapsibleContext.Provider>
  );
}

export type CollapsibleTriggerSize = "sm" | "md";

export interface CollapsibleTriggerProps extends Omit<ComponentProps<"button">, "id" | "ref"> {
  /**
   * Your own button to use as the trigger, e.g. `<Button variant="ghost" />`. It must render a <button> and pass its
   * props and ref through; it gets the trigger's id, ARIA and click.
   */
  render?: ReactElement;
  /** The default trigger's height: 40 px, or 32 px for "sm". */
  size?: CollapsibleTriggerSize;
  ref?: Ref<HTMLButtonElement>;
}

const TRIGGER_SIZE: Record<CollapsibleTriggerSize, string> = {
  md: "min-h-10 gap-3 rounded-control px-3 py-2 text-body",
  sm: "min-h-8 gap-2 rounded-control-sm px-2.5 py-1.5 text-label",
};

/** The button that shows and hides the content. Put a CollapsibleIndicator in it for the turning chevron. */
export function CollapsibleTrigger({ render, size = "md", className = "", children, onClick, disabled, ref, ...rest }: CollapsibleTriggerProps) {
  const context = useCollapsibleContext("CollapsibleTrigger");
  type ButtonProps = ComponentProps<"button">;
  const child = render as ReactElement<ButtonProps> | undefined;
  const unavailable = context.disabled || disabled || child?.props.disabled;
  const setRef = useCallback(
    (node: HTMLButtonElement | null) => {
      context.triggerRef.current = node;
      assign(ref, node);
      assign(child?.props.ref as Ref<HTMLButtonElement> | undefined, node);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ref, child?.props.ref],
  );
  const click = (event: MouseEvent<HTMLButtonElement>) => {
    child?.props.onClick?.(event);
    onClick?.(event);
    if (!event.defaultPrevented && !unavailable) context.toggle();
  };
  const wiring = {
    id: context.triggerId,
    type: "button" as const,
    disabled: unavailable,
    "aria-expanded": context.open,
    "aria-controls": context.contentId,
    "data-slot": "collapsible-trigger",
    "data-state": context.open ? "open" : "closed",
    onClick: click,
    ref: setRef,
  };

  if (child) {
    return cloneElement(child, {
      ...rest,
      ...wiring,
      className: [className, child.props.className].filter(Boolean).join(" "),
      children: children === undefined ? child.props.children : children,
    } as ButtonProps);
  }

  return (
    <button
      {...rest}
      {...wiring}
      className={`group/collapsible flex w-full items-center text-start font-medium leading-5 text-ink outline-none transition-colors enabled:hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50 ${TRIGGER_SIZE[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export interface CollapsibleContentProps extends Omit<ComponentProps<"div">, "id" | "ref"> {
  /** Padding and layout for the content, inside the part that folds, e.g. "pt-2 ps-3". */
  contentClassName?: string;
  ref?: Ref<HTMLDivElement>;
}

/** What shows and hides. It eases its height; once folded it is hidden, so nothing in it can take focus. */
export function CollapsibleContent({ className = "", contentClassName = "", children, ref, ...rest }: CollapsibleContentProps) {
  const context = useCollapsibleContext("CollapsibleContent");
  const box = useRef<HTMLDivElement | null>(null);
  // Folded and settled: hidden, so nothing inside is reachable. It stays rendered, so its state survives a fold.
  // Opening clears it in the same render, so the height eases from a box that is laid out.
  const [settled, setSettled] = useState(!context.open);
  if (context.open && settled) setSettled(false);
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      box.current = node;
      assign(ref, node);
    },
    [ref],
  );

  // Focus inside the content when it folds goes back to the trigger, so it is not lost.
  useLayoutEffect(() => {
    if (!context.open && box.current?.contains(document.activeElement)) context.triggerRef.current?.focus({ preventScroll: true });
  }, [context.open, context.triggerRef]);

  return (
    <motion.div
      {...(rest as object)}
      ref={setRef}
      id={context.contentId}
      role="region"
      aria-labelledby={context.triggerId}
      hidden={settled || undefined}
      inert={!context.open}
      data-slot="collapsible-content"
      data-state={context.open ? "open" : "closed"}
      initial={false}
      animate={{ height: context.open ? "auto" : 0 }}
      transition={context.reduce ? { duration: 0 } : springs.glide}
      onAnimationComplete={() => {
        if (!context.open) setSettled(true);
      }}
      className={`overflow-hidden ${className}`}
    >
      <motion.div
        initial={false}
        animate={{ opacity: context.open ? 1 : 0 }}
        transition={context.reduce ? { duration: 0 } : { duration: context.open ? durations.base : durations.instant, ease: easings.out }}
        className={`flow-root ${contentClassName}`}
      >
        {children as ReactNode}
      </motion.div>
    </motion.div>
  );
}

export type CollapsibleIndicatorProps = Omit<ComponentProps<"span">, "ref">;

/** A chevron that turns when the content opens. Put it last in the trigger; pass children to use your own glyph. */
export function CollapsibleIndicator({ className = "", children, ...rest }: CollapsibleIndicatorProps) {
  const { open, reduce } = useCollapsibleContext("CollapsibleIndicator");
  return (
    <motion.span
      {...(rest as object)}
      aria-hidden="true"
      data-slot="collapsible-indicator"
      initial={false}
      animate={{ rotate: open ? 180 : 0 }}
      transition={reduce ? { duration: 0 } : springs.glide}
      className={`ms-auto inline-flex shrink-0 items-center justify-center text-ink-muted ${className}`}
    >
      {children ?? <ChevronDown size={16} strokeWidth={1.75} />}
    </motion.span>
  );
}
