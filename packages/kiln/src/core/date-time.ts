/*!
 * Kiln · core · date and time hooks
 * `useToday` is ported from Arc (https://github.com/kuratlielia/uiarc), lib/use-today.ts @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * `usePickerLayer` is original Kiln work.
 */
"use client";

// React pieces shared by the date and time pickers: the viewer's today, and the anchored panel a picker opens.

import { useCallback, useMemo, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { autoUpdate, flip, offset, shift, size, useFloating, useInteractions, useFloatingNodeId, type Placement } from "@floating-ui/react";
import { useLayerHost, type LayerHost } from "./layer.js";
import { useLayerDismiss } from "./layer-dismiss.js";
import { useLayerFocus } from "./layer-container.js";
import { parseISODate, toISODate } from "./dates.js";

/** Today turns over at local midnight; coming back to the tab, focusing the window or waking the device reads it again. */
function subscribeToday(notify: () => void) {
  let timer = 0;
  const arm = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = window.setTimeout(() => {
      notify();
      arm();
    }, midnight.getTime() - now.getTime() + 1000);
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") notify();
  };
  arm();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", notify);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", notify);
  };
}
const readToday = () => toISODate(new Date());
const serverToday = () => "";

/**
 * The viewer's local date at midnight. Undefined on the server and while hydrating, so markup never depends on the
 * server's clock or time zone; afterwards it follows the real date across midnight. Pass `fixed` (e.g. a demo's or a
 * test's "today") to use that day instead.
 */
export function useToday(fixed?: Date | null): Date | undefined {
  const key = useSyncExternalStore(fixed ? noSubscribe : subscribeToday, fixed ? () => toISODate(fixed) : readToday, fixed ? () => toISODate(fixed) : serverToday);
  return useMemo(() => parseISODate(key) ?? undefined, [key]);
}
const noSubscribe = () => () => {};

export interface PickerLayerOptions {
  open: boolean;
  /** Called when the layer asks to close: a press outside it. Escape and picks are the component's to handle. */
  onOpenChange: (open: boolean) => void;
  /** Where the panel prefers to sit; it flips and shifts to stay on screen. Default "bottom-start". */
  placement?: Placement;
  /** The control that opened it, which gets focus back when a press on empty page closes the panel. */
  trigger: RefObject<HTMLElement | null>;
  /** Make the panel at least as wide as the field, as a list of options is. */
  matchWidth?: boolean;
}

export interface PickerLayer {
  /** Ref for the field the panel lines up with (its reference element). */
  setAnchor: (node: HTMLElement | null) => void;
  /** Ref for the positioned wrapper around the panel. */
  setFloating: (node: HTMLElement | null) => void;
  floatingStyles: CSSProperties;
  /** The Floating UI context, for `FloatingFocusManager`. */
  context: ReturnType<typeof useFloating>["context"];
  /** The side the panel ended up on after flipping, e.g. "top-start". */
  placement: Placement;
  /** Where to portal the panel: `<FloatingPortal root={host.root}>`, plus `dark` on the panel when `host.dark`. */
  host: LayerHost;
  /** Props for the anchor field (outside-press tracking). */
  getReferenceProps: ReturnType<typeof useInteractions>["getReferenceProps"];
  /** Props for the positioned wrapper. */
  getFloatingProps: ReturnType<typeof useInteractions>["getFloatingProps"];
  /** The panel may move focus into itself: false in a layer container that focus was outside of as it opened. */
  mayFocus: boolean;
}

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The anchored panel of a picker (a calendar, a list of times): placed under its field with Floating UI, flipped and
 * shifted to stay on screen and capped to the room left, closed by a press outside it, and mounted where
 * `useLayerHost` says, so it works inside an open modal dialog. The component renders the panel itself.
 */
export function usePickerLayer({ open, onOpenChange, placement = "bottom-start", trigger, matchWidth = false }: PickerLayerOptions): PickerLayer {
  const anchor = useRef<HTMLElement | null>(null);
  const change = useRef(onOpenChange);
  change.current = onOpenChange;
  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();
  const { refs, floatingStyles, context, placement: side } = useFloating({
    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      // A press on empty page while focus is in the panel would leave focus on <body>: send it back to the field.
      // A press on another control lets that control keep it.
      if (!next && reason === "outside-press") {
        const target = event?.target instanceof Element ? event.target : null;
        if (!target?.closest(FOCUSABLE) && refs.floating.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      }
      change.current(next);
    },
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      size({
        padding: 8,
        apply({ availableHeight, elements, rects }) {
          // Never taller than the room left on its side; the panel scrolls inside when a phone screen is short.
          elements.floating.style.maxHeight = `${Math.max(200, Math.floor(availableHeight))}px`;
          if (matchWidth) elements.floating.style.minWidth = `${Math.round(rects.reference.width)}px`;
        },
      }),
    ],
  });
  // Escape stays with the component: it must cancel the key so an open modal dialog around it does not close too.
  const dismiss = useLayerDismiss(context, { escapeKey: false });
  const { getReferenceProps, getFloatingProps } = useInteractions([dismiss]);
  const host = useLayerHost(anchor, open);
  const mayFocus = useLayerFocus(open);
  const setAnchor = useCallback(
    (node: HTMLElement | null) => {
      anchor.current = node;
      refs.setReference(node);
    },
    [refs],
  );
  return { setAnchor, setFloating: refs.setFloating, floatingStyles, context, placement: side, host, getReferenceProps, getFloatingProps, mayFocus };
}
