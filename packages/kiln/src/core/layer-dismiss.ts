"use client";

// Closing a layer placed with Floating UI: a menu, a popover, a tooltip, a select list, a picker panel. A module of its
// own, so layer.ts, which modal layers and layer containers use too, doesn't bring Floating UI into a page without one.

import { useEffect, useLayoutEffect, useRef } from "react";
import { useDismiss, useFloatingTree, type FloatingRootContext, type UseDismissProps } from "@floating-ui/react";
import { inLayerScope } from "./layer.js";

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
