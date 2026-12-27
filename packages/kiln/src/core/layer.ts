"use client";

// Where a layer that renders outside its trigger's DOM mounts: a menu, a hover card, a select list, a picker panel, a
// suggestion list. A modal <dialog> (opened with showModal) paints above the page and makes everything outside it
// inert, so a layer opened from inside one must mount inside that dialog to stay visible and clickable. Everywhere
// else it mounts in document.body. Modal layers keep their <dialog> element a full-viewport box that neither clips nor
// transforms (they animate the panel inside it), so a layer mounted there is placed against the viewport, unclipped.
//
// A layer container (LayerContainer, in layer-container.tsx) is a box that keeps the layers opened inside it: a
// preview, a phone mock-up, an embedded panel. It is the containing block of fixed and absolute layers and clips them,
// so a layer whose anchor sits in it mounts in it, and Escape or a press outside count only when they happen in it.

import { useEffect, useRef, useState, useLayoutEffect, type RefObject } from "react";
import { useDismiss, useFloatingTree, type FloatingRootContext, type UseDismissProps } from "@floating-ui/react";

/** The attribute that marks a layer container. */
export const LAYER_CONTAINER = "data-kiln-layer-container";
const CONTAINER = `[${LAYER_CONTAINER}]`;

/** The layer container that holds `node`, or null when it sits in the page itself. */
export function layerContainer(node: Node | null | undefined): HTMLElement | null {
  const el = node instanceof Element ? node : (node?.parentElement ?? null);
  return el?.closest<HTMLElement>(CONTAINER) ?? null;
}

/**
 * Whether an event at `target` reaches a layer anchored at `anchor`: always for a layer in the page, and for a layer in
 * a container only when the event happens in that container. Escape typed in the page's search box, or a press
 * elsewhere on the page, leaves a preview's open layers alone.
 */
export function inLayerScope(anchor: Element | null | undefined, target: EventTarget | null | undefined): boolean {
  const container = layerContainer(anchor);
  return !container || (target instanceof Node && container.contains(target));
}

// The last press on the page, for browsers that do not focus a button when it is clicked (Safari).
let lastPress: EventTarget | null = null;
let tracking = false;
/** Starts remembering where the last press landed. Layer containers call it when they mount. */
export function trackPresses(): void {
  if (tracking || typeof document === "undefined") return;
  tracking = true;
  document.addEventListener("pointerdown", (e) => (lastPress = e.target), true);
}

/**
 * Whether focus is inside `container` now: the focused element is in it, or nothing is focused and the last press
 * landed in it. A layer in a container moves focus in only then; otherwise the page keeps focus, so a preview that
 * opens its layers by itself never takes it from someone typing elsewhere.
 */
export function focusIsIn(container: Element | null | undefined): boolean {
  if (!container || typeof document === "undefined") return false;
  const active = document.activeElement;
  if (active && active !== document.body) return container.contains(active);
  return lastPress instanceof Node && container.contains(lastPress);
}

/**
 * The box a layer placed inside `root` is positioned and kept in: the layer container that holds it, else the viewport.
 * `left` and `top` are where that box starts on screen, so a fixed layer inside a container subtracts them.
 */
export function layerFrame(root: Element | null | undefined): { left: number; top: number; width: number; height: number } {
  const container = layerContainer(root);
  if (container) {
    const r = container.getBoundingClientRect();
    return { left: r.left + container.clientLeft, top: r.top + container.clientTop, width: container.clientWidth, height: container.clientHeight };
  }
  const html = typeof document === "undefined" ? null : document.documentElement;
  return { left: 0, top: 0, width: html?.clientWidth || window.innerWidth, height: html?.clientHeight || window.innerHeight };
}

export interface LayerHost {
  /** The element to portal into: the open dialog that holds the anchor, else `document.body`. Null before mount. */
  root: HTMLElement | null;
  /** The anchor sits in a `.dark` scope that `root` is outside of: add `dark` to the layer so it keeps its colours. */
  dark: boolean;
}

/**
 * Works out the host for a layer anchored to `anchor` (its trigger or reference element): the nearest of an open
 * <dialog> and a layer container around it, else `document.body`.
 */
export function layerHost(anchor: Element | null | undefined): LayerHost {
  if (!anchor) return { root: null, dark: false };
  const root = anchor.closest<HTMLElement>(`dialog[open], ${CONTAINER}`) ?? anchor.ownerDocument.body;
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

/** The open layers nested in the tree node `id`, at any depth (Floating UI's tree, see layer-tree.tsx). */
export function openChildren(tree: ReturnType<typeof useFloatingTree>, id: string | undefined) {
  const nodes = tree?.nodesRef.current ?? [];
  const found: typeof nodes = [];
  const walk = (parent: string | undefined) => {
    for (const node of nodes) {
      if (node.parentId !== parent || !node.context?.open) continue;
      found.push(node);
      walk(node.id);
    }
  };
  if (id) walk(id);
  return found;
}

/**
 * Floating UI's `useDismiss`, aware of layer containers: in one, Escape and a press outside close the layer only when
 * they happen inside that container. Takes the same options. Escape is read here rather than by Floating UI, which
 * stops the key from reaching the window, where an open modal listens for it.
 */
export function useLayerDismiss(context: FloatingRootContext, props: UseDismissProps = {}) {
  const { escapeKey = true, outsidePress = true, enabled = true, bubbles } = props;
  const tree = useFloatingTree();
  const anchor = () => {
    const el = context.elements.domReference;
    return el instanceof Element ? el : null;
  };
  const dismiss = useDismiss(context, {
    ...props,
    escapeKey: false,
    outsidePress:
      outsidePress === false
        ? false
        : (event) => inLayerScope(anchor(), event.target) && (typeof outsidePress === "function" ? outsidePress(event) : true),
  });
  const latest = useRef({ context, bubbles, tree });
  useLayoutEffect(() => {
    latest.current = { context, bubbles, tree };
  });
  const { open } = context;
  useEffect(() => {
    if (!open || !enabled || !escapeKey) return;
    let composing = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      clearTimeout(timer);
      composing = true;
    };
    // Safari ends the composition before the keydown that ended it: wait a moment.
    const end = () => {
      timer = setTimeout(() => (composing = false), 5);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || composing || e.isComposing) return;
      const { context: ctx, bubbles: b, tree: t } = latest.current;
      if (!ctx.open || !inLayerScope(anchor(), e.target)) return;
      const bubble = typeof b === "object" ? b.escapeKey : b;
      if (!bubble) {
        e.stopPropagation();
        // A layer open inside this one takes the key first.
        const id = ctx.dataRef.current.floatingContext?.nodeId;
        if (openChildren(t, id).some((child) => !child.context?.dataRef.current.__escapeKeyBubbles)) return;
      }
      ctx.onOpenChange(false, e, "escape-key");
    };
    const doc = (context.elements.floating ?? anchor())?.ownerDocument ?? document;
    doc.addEventListener("keydown", onKey);
    doc.addEventListener("compositionstart", start);
    doc.addEventListener("compositionend", end);
    return () => {
      clearTimeout(timer);
      doc.removeEventListener("keydown", onKey);
      doc.removeEventListener("compositionstart", start);
      doc.removeEventListener("compositionend", end);
    };
    // context.elements: the listener moves with the floating element's document.
  }, [open, enabled, escapeKey, context.elements]);
  return dismiss;
}
