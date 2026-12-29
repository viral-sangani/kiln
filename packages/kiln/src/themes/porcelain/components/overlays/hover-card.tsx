/*!
 * Kiln · Porcelain · Hover card
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/hover-card/hover-card.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module, Floating UI instead of Radix and hand-made timers
 * (useHover with safePolygon, so the pointer can cross into the card; useFocus for keyboard focus), Kiln's Avatar in
 * the profile, and a controlled `open` pair. Kept from Arc: the 500 ms wait, the 140 ms grace, one card at a time,
 * the 80 ms warm hand-off between triggers, opening on keyboard focus only when it is visible, and Escape staying
 * closed until the pointer leaves. On touch a tap does what the trigger does (a link navigates) and the card never
 * opens: a first tap that only previews would make every mention take two taps.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { cloneElement, useEffect, useId, useRef, type ComponentProps, type CSSProperties, type HTMLAttributes, type ReactElement, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  size,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useMergeRefs,
  useRole,
  useFloatingNodeId,
} from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../../core/layer.js";
import { useLayerDismiss } from "../../../../core/layer-dismiss.js";
import { originOf, placementOf, towardAnchor } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";
import { Avatar } from "../data-display/avatar.js";

export type HoverCardSide = "top" | "right" | "bottom" | "left";
export type HoverCardAlign = "start" | "center" | "end";

/** Moving to another trigger within this window opens its card almost at once. */
const SKIP_WINDOW = 300;
/** Even warm, a trigger waits this long, so a pointer crossing it on its way into an open card doesn't steal it. */
const INTENT = 80;

/** One hover card is open on the page at a time. While one is open, or just after, the next opens without the wait. */
let current: { id: string; close: () => void } | null = null;
let closedAt = -Infinity;
const warm = () => current !== null || performance.now() - closedAt < SKIP_WINDOW;

type NativeDiv = Omit<ComponentProps<"div">, "content" | "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface HoverCardProps extends NativeDiv {
  /** The trigger: a link or a button that works on its own, e.g. <a href="/people/ines">@ines</a>. It gets
   *  aria-describedby while the card shows. */
  children: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** The preview, read-only: HoverCardProfile for a person, or any summary of a link or a repository. */
  content: ReactNode;
  /** Which side of the trigger it opens on. It flips when there is no room. */
  side?: HoverCardSide;
  /** Which edge of the trigger it lines up with. */
  align?: HoverCardAlign;
  /** Milliseconds of hover before the first card opens. */
  openDelay?: number;
  /** Milliseconds of grace after the pointer leaves, so it can travel into the card. */
  closeDelay?: number;
  /** Controlled open state. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Card width in px. */
  width?: number;
  /** Stops it opening. */
  disabled?: boolean;
}

/**
 * A rich preview of a person, a link or a repository that opens after a short hover or on keyboard focus, for
 * mentions, avatars and references where a click should stay free for navigation. It stays open while the pointer
 * travels into it and closes on leave or Escape. It never opens on touch, and screen readers hear it only as a
 * description, so it is never the only way to reach the information: the trigger should lead to the full page.
 * Other div props, such as className, go to the card.
 */
export function HoverCard({
  children,
  content,
  side = "bottom",
  align = "center",
  openDelay = 500,
  closeDelay = 140,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  width = 296,
  disabled = false,
  ref,
  style,
  className = "",
  ...rest
}: HoverCardProps) {
  const popoverSkin = useSkin("popover", "panel");
  const id = useId();
  const reduce = useReduceMotion();
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  const triggerRef = useRef<HTMLElement | null>(null);
  const host = useLayerHost(triggerRef, open);
  // Opened while another card was showing: it only fades, without the grow.
  const instant = useRef(false);
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();

  const floating = useFloating<HTMLElement>({
    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      if (next) instant.current = warm();
      setOpen(next);
    },
    placement: placementOf(side, align),
    strategy: "fixed",
    middleware: [
      offset(8),
      flip({ padding: 12 }),
      shift({ padding: 12 }),
      size({
        padding: 12,
        apply({ availableWidth, elements }) {
          elements.floating.style.maxWidth = `${Math.max(200, availableWidth)}px`;
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const { refs, floatingStyles, context, placement } = floating;
  const hover = useHover(context, {
    enabled: !disabled,
    mouseOnly: true,
    // `move: false`: after Escape, a pointer resting on the trigger leaves it closed until it leaves and comes back.
    move: false,
    delay: () => ({ open: warm() ? INTENT : openDelay, close: closeDelay }),
    handleClose: safePolygon(),
  });
  const focus = useFocus(context, { enabled: !disabled, visibleOnly: true });
  const dismiss = useLayerDismiss(context);
  const role = useRole(context, { role: "tooltip" });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role]);

  // One at a time: opening this card closes the one before it.
  useEffect(() => {
    if (!open) return;
    if (current && current.id !== id) current.close();
    current = { id, close: () => setOpenRef.current(false) };
    return () => {
      if (current?.id === id) {
        current = null;
        closedAt = performance.now();
      }
    };
  }, [open, id]);

  const triggerProps = children.props;
  const mergedRef = useMergeRefs([refs.setReference, triggerRef, triggerProps.ref]);
  const fromTravel = reduce || instant.current ? {} : { scale: 0.96, ...towardAnchor(placement, 4) };

  return (
    <>
      {cloneElement(children, getReferenceProps({ ...triggerProps, ref: mergedRef } as HTMLAttributes<Element>) as HTMLAttributes<HTMLElement>)}
      <AnimatePresence>
        {open && (
          <FloatingPortal key="card" root={host.root} preserveTabOrder={false}>
            <Card
              floatingRef={refs.setFloating}
              style={floatingStyles}
              props={getFloatingProps()}
              dark={host.dark}
            >
              <motion.div
                {...popoverSkin?.host}
                {...rest}
                ref={ref}
                initial={{ opacity: 0, ...fromTravel }}
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                exit={{ opacity: 0, ...fromTravel, transition: reduce ? { duration: 0 } : { duration: 0.12, ease: easings.inOut } }}
                transition={reduce || instant.current ? { duration: durations.fast } : { ...springs.glide, opacity: { duration: durations.fast, ease: easings.out } }}
                style={{ ...style, width, transformOrigin: originOf(placement) }}
                className={`max-w-full rounded-menu bg-float p-4 text-start text-body leading-5 text-ink shadow-floating ${className}`}
              >
                {popoverSkin?.layer}
                {content}
              </motion.div>
            </Card>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  );
}

/** The positioned box. While it animates out it no longer catches the pointer. */
function Card({ floatingRef, style, props, dark, children }: { floatingRef: (node: HTMLElement | null) => void; style: CSSProperties; props: Record<string, unknown>; dark: boolean; children: ReactNode }) {
  const present = useIsPresent();
  return (
    <div ref={floatingRef} style={style} {...props} className={`z-50 flex ${dark ? "dark" : ""} ${present ? "" : "pointer-events-none"}`}>
      {children}
    </div>
  );
}

export interface HoverCardStat {
  /** What it counts, e.g. "Reviews". */
  label: string;
  /** The number, e.g. 128 or "4.2k". */
  value: string | number;
}

export interface HoverCardProfileProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** The person's name, e.g. "Ines Okafor". */
  name: string;
  /** Role and team, e.g. "Product designer, Payments". */
  role?: string;
  /** A portrait URL. Initials show without one. */
  src?: string;
  /** A sentence or two about them. */
  bio?: string;
  /** A few numbers, e.g. [{ label: "Reviews", value: 128 }]. */
  stats?: HoverCardStat[];
  /** A quiet footer line, e.g. "Lisbon · 14:20 local time". */
  meta?: ReactNode;
}

/** A person preview for HoverCard: portrait, name, role, a short bio, a few numbers and a footer line. */
export function HoverCardProfile({ name, role, src, bio, stats = [], meta, className = "", ...rest }: HoverCardProfileProps) {
  return (
    <div {...rest} className={`grid gap-3 ${className}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="shrink-0">
          <Avatar name={name} src={src} size="lg" />
        </span>
        <span className="grid min-w-0">
          <span className="truncate text-body-lg font-medium leading-6 text-ink">{name}</span>
          {role && <span className="truncate text-label leading-5 text-ink-muted">{role}</span>}
        </span>
      </div>
      {bio && <p className="text-label leading-5 text-ink-muted">{bio}</p>}
      {stats.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3">
          {stats.map((stat) => (
            // The number leads on screen; the markup keeps label then value for screen readers.
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="text-caption leading-4 text-ink-muted">{stat.label}</dt>
              <dd className="text-body font-medium leading-5 tabular-nums text-ink">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {meta && <div className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted [&_svg]:size-3.5 [&_svg]:shrink-0">{meta}</div>}
    </div>
  );
}
