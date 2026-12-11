"use client";

// Where a layer that renders outside its trigger's DOM mounts: a menu, a hover card, a select list, a picker panel, a
// suggestion list. A modal <dialog> (opened with showModal) paints above the page and makes everything outside it
// inert, so a layer opened from inside one must mount inside that dialog to stay visible and clickable. Everywhere
// else it mounts in document.body. Modal layers keep their <dialog> element a full-viewport box that neither clips nor
// transforms (they animate the panel inside it), so a layer mounted there is placed against the viewport, unclipped.

import { useLayoutEffect, useState, type RefObject } from "react";

export interface LayerHost {
  /** The element to portal into: the open dialog that holds the anchor, else `document.body`. Null before mount. */
  root: HTMLElement | null;
  /** The anchor sits in a `.dark` scope that `root` is outside of: add `dark` to the layer so it keeps its colours. */
  dark: boolean;
}

/** Works out the host for a layer anchored to `anchor` (its trigger or reference element). */
export function layerHost(anchor: Element | null | undefined): LayerHost {
  if (!anchor) return { root: null, dark: false };
  const root = anchor.closest<HTMLElement>("dialog[open]") ?? anchor.ownerDocument.body;
  return { root, dark: !!anchor.closest(".dark") && !root.closest(".dark") };
}

/**
 * Cancels the Escape that closed a layer: call it from Floating UI's `onOpenChange` with its event and reason.
 * Floating UI's useDismiss stops the key but does not cancel it, and a modal reads an uncancelled Escape as its own:
 * the browser turns it into a close request for an open modal <dialog>, which it may carry out without asking the page
 * (Chrome does when nobody has clicked or typed since the page last refused one).
 */
export function claimEscape(event: Event | undefined, reason: string | undefined): void {
  if (reason === "escape-key" && event?.cancelable) event.preventDefault();
}

/**
 * Marks an open non-modal layer that, like a modal, reads Escape on the window after the page's own handlers: the App
 * shell's nav drawer. A modal around it has listened since before it opened, so it would hear the key first and close
 * with the drawer still open. While a marked layer is open inside the topmost modal, that modal leaves Escape to it.
 * Set the attribute (to "") only while the layer is open.
 */
export const ESCAPE_LAYER = "data-kiln-escape-layer";

/**
 * `layerHost` for a layer that opens and closes, worked out again each time `open` turns true. Pass the anchor's ref
 * (or the element), then portal into `root` once it is set, e.g. `<FloatingPortal root={host.root}>`, and add `dark`
 * to the layer's class when `host.dark` is true.
 */
export function useLayerHost(anchor: RefObject<Element | null> | Element | null, open: boolean): LayerHost {
  const [host, setHost] = useState<LayerHost>({ root: null, dark: false });
  useLayoutEffect(() => {
    if (!open) return;
    const next = layerHost(anchor && "current" in anchor ? anchor.current : anchor);
    setHost((was) => (was.root === next.root && was.dark === next.dark ? was : next));
  }, [anchor, open]);
  return host;
}
