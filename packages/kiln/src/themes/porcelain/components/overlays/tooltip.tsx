/*!
 * Kiln · Porcelain · Tooltip
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/overlays/tooltip.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Rewritten for Kiln: Floating UI places the bubble (offset, flip, shift, arrow, autoUpdate) in a layer that mounts
 * where useLayerHost says, so a parent's overflow or stacking context can't clip it and it works inside an open modal
 * dialog; the tip follows the side it lands on and keeps pointing at the trigger when the bubble shifts; Escape is used
 * up, so a dialog around the trigger stays open; with reduced motion it only fades, and leaves at once. Kept from UI
 * Stacks: the props, the one-line label and the 240 px card, the shortcut chips, the rounded tip, the hover delay and
 * grace period, opening on keyboard focus only, and hiding on a press. scripts/port-uistacks.mjs leaves this file alone.
 */
"use client";

import { cloneElement, useEffect, useId, useLayoutEffect, useMemo, useRef, type ComponentProps, type CSSProperties, type FocusEvent, type HTMLAttributes, type ReactElement, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloatingPortal, arrow as tipMiddleware, autoUpdate, flip, offset, shift, useFloating, useHover, useInteractions, useFloatingNodeId, type ElementProps } from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../../core/layer.js";
import { useLayerDismiss } from "../../../../core/layer-dismiss.js";
import { originOf, towardAnchor } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipAlign = "start" | "center" | "end";

/** Other props, such as `style`, `id`, `data-*` and handlers, go on the inline wrapper around the trigger. */
export interface TooltipProps extends Omit<ComponentProps<"span">, "content" | "title" | "children"> {
  /** The hint. With size "md" it is the line under the title. */
  content: ReactNode;
  /** Bold first line of the "md" card. */
  title?: string;
  /** Keys shown as chips, e.g. ["⌘", "D"]. */
  shortcut?: string[];
  /** Preferred side; it flips to the opposite side when the viewport has no room, and above or below when neither
   *  side has, e.g. a 240 px card to the right of a trigger on a phone. */
  side?: TooltipSide;
  /** How the bubble lines up with the trigger along that side; start follows the writing direction above or below. */
  align?: TooltipAlign;
  /** "sm" is a one-line label; "md" is a 240 px card with a title. */
  size?: "sm" | "md";
  /** The rounded tip that points at the trigger. */
  arrow?: boolean;
  /** Milliseconds of hover or keyboard focus before it opens. */
  delay?: number;
  /** Controlled open state, e.g. to show it during an onboarding step. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it shows or hides, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Stops it showing, e.g. while a menu from the same button is open. */
  disabled?: boolean;
  /** One focusable element, such as a button or a link. It gets aria-describedby while the tooltip shows: the shortcut
   *  alone when its aria-label already says the tip's words. */
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  /** Classes for the inline wrapper around the trigger. */
  className?: string;
}

const GAP = 4; // trigger to the tip's point, or to the bubble when there is no tip
const TIP = 6; // how far the tip stands out of the bubble
const EDGE = 8; // kept free at the viewport edge
const GRACE = 120; // ms the pointer has to cross from the trigger onto the bubble
// A caller's absolute, fixed or sticky (in `className`) replaces the wrapper's own `relative`.
const POSITIONED = /(?:^|\s)(?:absolute|fixed|sticky)(?=\s|$)/;
/** The bubble's edge the tip sits on, for each side the bubble lands on. */
const EDGE_OF = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

// The kit's rounded tip, one drawing per side (it points at the trigger).
const ARROW: Record<TooltipSide, { w: number; h: number; d: string }> = {
  top: { w: 12, h: 6, d: "M0 0H12L7.41 4.59C6.63 5.37 5.37 5.37 4.59 4.59L0 0Z" },
  bottom: { w: 12, h: 6, d: "M0 6H12L7.41 1.41C6.63 0.63 5.37 0.63 4.59 1.41L0 6Z" },
  left: { w: 6, h: 12, d: "M0 0V12L4.59 7.41C5.37 6.63 5.37 5.37 4.59 4.59L0 0Z" },
  right: { w: 6, h: 12, d: "M6 0V12L1.41 7.41C0.63 6.63 0.63 5.37 1.41 4.59L6 0Z" },
};

function Keys({ id, keys }: { id: string; keys: string[] }) {
  return (
    <span id={id} dir="ltr" className="flex shrink-0 items-center gap-1">
      {keys.map((k) => (
        <kbd
          key={k}
          className="grid h-5 min-w-5 place-items-center rounded-chip bg-[color-mix(in_srgb,var(--kiln-on-contrast)_18%,transparent)] px-1 font-sans text-caption font-medium leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}

/**
 * A short hint for a control, with an optional shortcut, shown after a short hover or on keyboard focus. It renders in
 * a layer above the page, so a clipping parent never cuts it off, and it describes its trigger while it shows. It is
 * never the only name of a control: an icon button still needs its own aria-label.
 */
export function Tooltip({
  content,
  title,
  shortcut,
  side: preferred = "top",
  align = "center",
  size = "sm",
  arrow = true,
  delay = 300,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  children,
  className = "",
  ref,
  ...rest
}: TooltipProps) {
  const id = useId();
  const reduce = useReduceMotion();
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  const tipRef = useRef<SVGSVGElement>(null);
  const focusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();

  const floating = useFloating<HTMLSpanElement>({
    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      // Escape hides it, and is used up so a dialog around the trigger stays open.
      claimEscape(event, reason);
      clearTimeout(focusTimer.current);
      setOpen(next);
    },
    placement: align === "center" ? preferred : `${preferred}-${align}`,
    strategy: "fixed",
    middleware: [
      offset(arrow ? GAP + TIP - 1 : GAP),
      // The opposite side first; when neither has room (a card beside a trigger on a phone), above or below. Overflow
      // along the side is shift's to fix, so it never sends a tip at the top edge to the side instead of below.
      flip({ padding: EDGE, crossAxis: false, fallbackAxisSideDirection: "end" }),
      shift({ padding: EDGE }),
      // Kept off the bubble's rounded corners.
      arrow && tipMiddleware({ element: tipRef, padding: size === "sm" ? 8 : 14 }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const { refs, floatingStyles, context, middlewareData, update } = floating;
  const side = floating.placement.split("-")[0] as TooltipSide;
  const wrapperRef = useMergedRefs(refs.setReference, ref);

  // Hover opens it after `delay`; the grace period lets the pointer cross onto the bubble, which stays hoverable.
  // Without `move`, a pointer resting on the trigger after a press or Escape leaves it hidden until it comes back.
  const hover = useHover(context, { enabled: !disabled, mouseOnly: true, move: false, delay: { open: delay, close: GRACE } });
  // A press on the trigger hides it, and so does one anywhere else.
  const dismiss = useLayerDismiss(context, { referencePress: true });
  // Keyboard focus opens it after the same delay; a click that focuses the trigger does not.
  const focus = useMemo<ElementProps>(
    () => ({
      reference: {
        onFocus(event: FocusEvent<Element>) {
          if (disabled || !(event.target as Element).matches(":focus-visible")) return;
          clearTimeout(focusTimer.current);
          const show = () => context.onOpenChange(true, event.nativeEvent, "focus");
          if (delay > 0) focusTimer.current = setTimeout(show, delay);
          else show();
        },
        onBlur(event: FocusEvent<Element>) {
          clearTimeout(focusTimer.current);
          context.onOpenChange(false, event.nativeEvent, "focus-out");
        },
      },
    }),
    [context, delay, disabled],
  );
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, dismiss, focus]);
  const host = useLayerHost(refs.domReference, open);

  useEffect(() => {
    const timer = focusTimer;
    return () => clearTimeout(timer.current);
  }, []);
  // The tip's box turns with the side, so measure again once it has (a `side` change while it shows).
  useLayoutEffect(() => {
    if (open) update();
  }, [open, side, update]);

  const keys = shortcut && shortcut.length > 0 ? <Keys id={`${id}-keys`} keys={shortcut} /> : null;
  // An icon button whose aria-label is the tip's own words ("Bold" under "Bold") would hear them twice: then the tip
  // describes it with the shortcut alone, or not at all.
  const label = children.props["aria-label"];
  const echoes = typeof content === "string" && typeof label === "string" && label.trim().toLowerCase() === content.trim().toLowerCase();
  const describedBy = echoes ? (keys ? `${id}-keys` : undefined) : id;
  const own = children.props["aria-describedby"];
  const trigger = cloneElement(children, { "aria-describedby": open ? [own, describedBy].filter(Boolean).join(" ") || undefined : own });
  const tip = ARROW[side];
  const at = middlewareData.arrow;
  const tipStyle: CSSProperties = { left: at?.x ?? "", top: at?.y ?? "", [EDGE_OF[side]]: 1 - TIP };
  // The bubble grows out of the tip, wherever the shift has put it.
  const vertical = side === "top" || side === "bottom";
  const origin =
    arrow && at && vertical && at.x != null
      ? `${at.x + tip.w / 2}px ${side === "top" ? "100%" : "0%"}`
      : arrow && at && !vertical && at.y != null
        ? `${side === "left" ? "100%" : "0%"} ${at.y + tip.h / 2}px`
        : originOf(side);
  const from = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, ...towardAnchor(side, 4) };

  return (
    <span {...getReferenceProps(rest)} ref={wrapperRef} className={`${POSITIONED.test(className) ? "" : "relative "}inline-flex ${className}`}>
      {trigger}
      <AnimatePresence>
        {open && host.root && (
          <FloatingPortal key="tooltip" root={host.root} preserveTabOrder={false}>
            <div
              ref={refs.setFloating}
              id={id}
              role="tooltip"
              data-side={side}
              style={floatingStyles}
              {...getFloatingProps({ onPointerDown: (event) => context.onOpenChange(false, event.nativeEvent, "click") })}
              className={`z-50 ${host.dark ? "dark" : ""}`}
            >
              <motion.span
                initial={from}
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                exit={{ ...from, transition: reduce ? { duration: 0 } : { duration: 0.12 } }}
                transition={reduce ? { duration: durations.instant } : springs.snap}
                style={{ transformOrigin: origin }}
                className="relative flex"
              >
                <span
                  className={`flex bg-contrast text-on-contrast shadow-resting ${
                    size === "sm" ? "h-7 items-center gap-2 whitespace-nowrap rounded-chip px-2.5" : "w-[240px] max-w-[calc(100vw-16px)] flex-col gap-1 rounded-menu px-3 py-2.5"
                  }`}
                >
                  {size === "sm" ? (
                    <>
                      <span className="text-caption font-medium leading-4">{content}</span>
                      {keys}
                    </>
                  ) : (
                    <>
                      {(title || keys) && (
                        <span className="flex items-center gap-2">
                          <span className="min-w-0 flex-1 text-label font-medium leading-5">{title}</span>
                          {keys}
                        </span>
                      )}
                      <span className="text-caption leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{content}</span>
                    </>
                  )}
                </span>
                {arrow && (
                  <svg ref={tipRef} width={tip.w} height={tip.h} viewBox={`0 0 ${tip.w} ${tip.h}`} aria-hidden style={tipStyle} className="absolute text-contrast">
                    <path d={tip.d} fill="currentColor" />
                  </svg>
                )}
              </motion.span>
            </div>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </span>
  );
}
