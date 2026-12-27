"use client";

// Layers inside layers: a date picker, a select list or a menu opened from a Popover, a dialog opened from one. Each
// mounts in its own portal, so in the DOM it sits outside the layer that holds it, and a press in it would read as a
// press outside. Floating UI's tree follows the React tree instead: every layer registers a node, and a layer rendered
// inside another becomes its child. A layer then counts presses and focus in its open children as inside, and leaves
// Escape to the innermost one. Floating UI layers pass `nodeId` to useFloating; a layer that can hold others wraps what
// it renders in `<LayerNode id={nodeId}>`, and its outermost component in `<LayerTree>`. Modal layers join through
// LayerParent (layer.ts), so they don't bring Floating UI along.

import { FloatingNode, FloatingTree, useFloatingNodeId, useFloatingTree, type FloatingContext } from "@floating-ui/react";
import { useCallback, useLayoutEffect, type ReactNode } from "react";
import { LayerParent } from "./layer.js";
import { openChildren } from "./layer-dismiss.js";

/** Starts a tree unless one is already open around it, so a layer inside another joins its parent's tree. */
export function LayerTree({ children }: { children: ReactNode }) {
  const tree = useFloatingTree();
  return tree ? <>{children}</> : <FloatingTree>{children}</FloatingTree>;
}

/** What the tree reads of a layer: whether it is open, and its elements. Floating UI fills this in for its own layers. */
const nodeContext = (open: boolean, floating: HTMLElement | null, reference: Element | null) =>
  ({ open, elements: { floating, reference, domReference: reference }, dataRef: { current: {} } }) as unknown as FloatingContext;

/** Makes the layer `id` the parent of the layers rendered inside it, modal ones too. */
export function LayerNode({ id, children }: { id: string | undefined; children: ReactNode }) {
  const tree = useFloatingTree();
  const adopt = useCallback(
    (dialog: HTMLElement) => {
      const node = { id: `${id}/${dialog.id}`, parentId: id ?? null, context: nodeContext(true, dialog, null) };
      tree?.addNode(node);
      return () => tree?.removeNode(node);
    },
    [tree, id],
  );
  return (
    <FloatingNode id={id}>
      <LayerParent.Provider value={adopt}>{children}</LayerParent.Provider>
    </FloatingNode>
  );
}

export interface LayerNodeOptions {
  open: boolean;
  /** The layer's own element: its panel. */
  floating: HTMLElement | null;
  /** What it is anchored to, if anything. */
  reference?: Element | null;
}

/**
 * Registers a layer that places itself (Popover) as a node of the tree around it, so the layer that holds it knows it
 * is open, and where. Returns the node id, for `<LayerNode>`.
 */
export function useLayerNode({ open, floating, reference = null }: LayerNodeOptions): string | undefined {
  const nodeId = useFloatingNodeId();
  const tree = useFloatingTree();
  // On every commit, as useFloating does: a node that moved to another parent starts without one.
  useLayoutEffect(() => {
    const node = tree?.nodesRef.current.find((n) => n.id === nodeId);
    if (node) node.context = nodeContext(open, floating, reference);
  });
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
