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
