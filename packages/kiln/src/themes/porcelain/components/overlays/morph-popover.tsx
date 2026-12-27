/*!
 * Kiln · Porcelain · Morph popover
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/popover-morph.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: one component with a `trigger` prop instead of three parts; Floating UI for placement, flipping,
 * dismissal and focus, mounted where the layer host says (so it works in an open dialog, and keeps a trigger's dark
 * scope); the reveal is a CSS variable animated in and out by Motion, so the exit is tracked by AnimatePresence
 * without a hand-rolled presence; an optional title, a padding scale, a render-prop `close`; tokens, the shared drop
 * shadow and the motion tokens. Kept from beUI: the full-size panel revealed by a clip from the corner nearest the
 * trigger, retraced on close, so content, edges and focus rings never scale; a fade alone under reduced motion.
 */
"use client";

import { cloneElement, useId, type CSSProperties, type HTMLAttributes, type ReactElement, type ReactNode, type Ref, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useClick,
  useFloating,
  useInteractions,
  useMergeRefs,
  useRole,
  type FloatingContext,
  useFloatingNodeId,
} from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { claimEscape, useLayerHost, useLayerDismiss } from "../../../../core/layer.js";
import { useLayerFocus } from "../../../../core/layer-container.js";
import { useControllableState } from "../../../../core/state.js";
import { guidanceDepth } from "../../../../core/guidance.js";

export type MorphPopoverSide = "top" | "bottom";
export type MorphPopoverAlign = "start" | "end";
/** Space around the body: md 16 px for text and forms, sm 6 px for a list of rows, none for content with its own. */
export type MorphPopoverPadding = "md" | "sm" | "none";

export interface MorphPopoverApi {
  /** Closes the popover; focus goes back to the trigger. */
  close: () => void;
}

export interface MorphPopoverProps {
  /** One button that opens and closes it, e.g. `<Button>Share</Button>`. It gets aria-expanded, aria-haspopup and aria-controls. */
  trigger: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** The panel body. Pass a function to get `close`, e.g. for a button that finishes the task. */
  children: ReactNode | ((api: MorphPopoverApi) => ReactNode);
  /** A heading at the top of the panel, which also names it, e.g. "Share this page". Without it the trigger names it. */
  title?: ReactNode;
  /** Preferred side of the trigger; it flips when there is no room. */
  side?: MorphPopoverSide;
  /** Lines the panel up with the trigger's start or end edge; the reveal starts from that corner. */
  align?: MorphPopoverAlign;
  /** Panel width in px, never wider than the viewport minus 24, e.g. 320. Leave it out to fit the content. */
  width?: number;
  /** Space around the body. */
  padding?: MorphPopoverPadding;
  /** Whether it is open (controlled). */
  open?: boolean;
  /** Open on first render (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the first control inside, else the panel. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Names the panel when there is no title and the trigger's name would not do. */
  "aria-label"?: string;
  /** Classes for the panel. */
  className?: string;
}

const PADDING: Record<MorphPopoverPadding, string> = { md: "p-4", sm: "p-1.5", none: "" };
/** How much of the panel the clip hides when the reveal starts (92% of each clipped side). */
const HIDDEN = 92;
const REVEAL = "--morph-popover-reveal";

/**
 * The clip-path that shows a panel at `placement` from its corner nearest the trigger. `inset` is how much of each
 * clipped side is hidden, as a CSS length (e.g. "46%" or a calc()); "0%" shows the whole panel.
 */
export function morphPopoverClip(placement: string, inset: string, radius = "var(--radius-menu)"): string {
  const [side, align = "start"] = placement.split("-");
  const top = side === "top" ? inset : "0%";
  const bottom = side === "bottom" ? inset : "0%";
  const right = align === "start" ? inset : "0%";
  const left = align === "end" ? inset : "0%";
  return `inset(${top} ${right} ${bottom} ${left} round ${radius})`;
}

/**
 * A popover whose full-size panel is revealed from the corner nearest its trigger, then retraces the same clip on
 * close. Content and edges keep their size throughout. It flips to stay on screen and closes on Escape or a press
 * outside.
 */
export function MorphPopover({
  trigger,
  children,
  title,
  side = "bottom",
  align = "end",
  width,
  padding = "md",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  initialFocus,
  "aria-label": ariaLabel,
  className = "",
}: MorphPopoverProps) {
  const reduce = useReduceMotion();
  const id = useId();
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();
  const floating = useFloating<HTMLElement>({
    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpen(next);
    },
    placement: `${side}-${align}`,
    strategy: "fixed",
    middleware: [
      offset(8),
      flip({ padding: 12, crossAxis: false }),
      shift({ padding: 12 }),
      size({
        padding: 12,
        apply({ availableHeight, availableWidth, elements }) {
          elements.floating.style.maxHeight = `${Math.max(120, availableHeight)}px`;
          elements.floating.style.maxWidth = `${Math.max(200, availableWidth)}px`;
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const { refs, context } = floating;
  const host = useLayerHost(refs.domReference, open);
  const click = useClick(context);
  const dismiss = useLayerDismiss(context);
  const role = useRole(context, { role: "dialog" });
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role]);

  const theirs = trigger.props;
  const triggerId = theirs.id ?? `${id}-trigger`;
  const ref = useMergeRefs([refs.setReference, theirs.ref]);
  const api: MorphPopoverApi = { close: () => setOpen(false) };

  return (
    <>
      {cloneElement(trigger, { ...getReferenceProps({ ...theirs, ref } as HTMLAttributes<Element>), id: triggerId } as HTMLAttributes<HTMLElement>)}
      <AnimatePresence>
        {open && (
          <MorphPopoverPanel
            key="panel"
            context={context}
            setFloating={refs.setFloating}
            floatingStyles={floating.floatingStyles}
            placement={floating.placement}
            floatingProps={getFloatingProps()}
            hostRoot={host.root}
            dark={host.dark}
            reduce={reduce}
            initialFocus={initialFocus}
            labelledBy={ariaLabel ? undefined : title ? `${id}-title` : triggerId}
            ariaLabel={ariaLabel}
            width={width}
            className={`${PADDING[padding]} ${className}`}
          >
            {title && (
              <h2 id={`${id}-title`} className="m-0 mb-2 text-body font-medium leading-5 text-ink">
                {title}
              </h2>
            )}
            {typeof children === "function" ? children(api) : children}
          </MorphPopoverPanel>
        )}
      </AnimatePresence>
    </>
  );
}

interface PanelProps {
  context: FloatingContext<HTMLElement>;
  setFloating: (node: HTMLElement | null) => void;
  floatingStyles: CSSProperties;
  placement: string;
  floatingProps: Record<string, unknown>;
  hostRoot: HTMLElement | null;
  dark: boolean;
  reduce: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  labelledBy?: string;
  ariaLabel?: string;
  width?: number;
  className: string;
  children: ReactNode;
}

function MorphPopoverPanel({ context, setFloating, floatingStyles, placement, floatingProps, hostRoot, dark, reduce, initialFocus, labelledBy, ariaLabel, width, className, children }: PanelProps) {
  // While it retraces it no longer takes clicks or holds focus: focus goes back at once, not after the clip.
  const present = useIsPresent();
  const mayFocus = useLayerFocus(true);
  const clip = reduce ? undefined : morphPopoverClip(placement, `calc((1 - var(${REVEAL})) * ${HIDDEN}%)`);
  return (
    <FloatingPortal root={hostRoot}>
      <FloatingFocusManager context={context} modal={false} initialFocus={initialFocus ?? 0} returnFocus disabled={!present || !mayFocus}>
        <div
          ref={setFloating}
          {...floatingProps}
          aria-labelledby={labelledBy}
          aria-label={ariaLabel}
          style={{ ...floatingStyles, ...guidanceDepth }}
          className={`z-50 flex outline-none ${dark ? "dark" : ""} ${present ? "" : "pointer-events-none"}`}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, [REVEAL]: 0 }}
            animate={
              reduce
                ? { opacity: 1, transition: { duration: durations.fast } }
                : { opacity: 1, [REVEAL]: 1, transition: { [REVEAL]: springs.glide, opacity: { duration: durations.instant / 2 } } }
            }
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, [REVEAL]: 0, transition: { [REVEAL]: { duration: durations.base, ease: easings.out }, opacity: { delay: durations.base * 0.75, duration: durations.base * 0.25 } } }
            }
            style={{ clipPath: clip, width }}
            // The edge is an inset ring, so the clip never cuts it.
            className={`max-h-[inherit] max-w-full overflow-y-auto overscroll-contain rounded-menu bg-panel text-left text-body leading-5 text-ink ring-1 ring-inset ring-line-faint dark:bg-float ${className}`}
          >
            {children}
          </motion.div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}
