"use client";

// Layers inside layers: a date picker, a select list or a menu opened from a Popover, a dialog opened from a hover
// card. Each one mounts in its own portal, so in the DOM it sits outside the layer that holds it, and a press in it
// would read as a press outside. Floating UI's tree follows the React tree instead: every layer registers a node, and
// a layer rendered inside another becomes its child. A layer then counts presses and focus in its open children as
// inside, and leaves Escape to the innermost one. Floating UI layers pass `nodeId` to useFloating; a layer that can hold
// others wraps what it renders in `<FloatingNode id={nodeId}>`, and its outermost component in `<LayerTree>`.

import { FloatingTree, useFloating, useFloatingNodeId, useFloatingTree } from "@floating-ui/react";
import type { ReactNode } from "react";
import { openChildren } from "./layer.js";

/** Starts a tree unless one is already open around it, so a layer inside another joins its parent's tree. */
export function LayerTree({ children }: { children: ReactNode }) {
  const tree = useFloatingTree();
  return tree ? <>{children}</> : <FloatingTree>{children}</FloatingTree>;
}

export interface LayerNodeOptions {
  open: boolean;
  /** The layer's own element: its panel, or its <dialog>. */
  floating: HTMLElement | null;
  /** What it is anchored to, if anything. */
  reference?: Element | null;
}

/**
 * Registers a layer that Floating UI does not place (a hand-placed popover, a modal <dialog>) as a node of the tree
 * around it, so the layer that holds it knows it is open, and where. Returns the node id, for `<FloatingNode>`.
 */
export function useLayerNode({ open, floating, reference = null }: LayerNodeOptions): string | undefined {
  const nodeId = useFloatingNodeId();
  useFloating({ nodeId, open, elements: { floating, reference } });
  return nodeId;
}

type Tree = ReturnType<typeof useFloatingTree>;

/** Whether a layer open inside the node `id` (at any depth) holds `target`: its panel, or what it is anchored to. */
export function inChildLayer(tree: Tree, id: string | undefined, target: Node | null | undefined): boolean {
  if (!target) return false;
  return openChildren(tree, id).some((node) => {
    const { floating, domReference } = node.context?.elements ?? {};
    return !!floating?.contains(target) || (domReference instanceof Element && domReference.contains(target));
  });
}

/** Whether any layer is open inside the node `id`: it takes Escape first. */
export function hasOpenChild(tree: Tree, id: string | undefined): boolean {
  return openChildren(tree, id).length > 0;
}
