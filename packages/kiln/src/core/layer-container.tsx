"use client";

// A box that keeps the layers opened inside it: a live preview, a phone mock-up, an embedded panel. Menus, popovers,
// tooltips, select lists, dialogs, drawers, sheets, the command palette and toasts opened inside it stay inside its
// box instead of covering the page. layer.ts finds it (layerHost mounts layers in it, useLayerDismiss reads Escape and
// presses in it); modal.ts opens modal layers in it without making the page inert. Core is not a Tailwind source, so
// its styles are inline.

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { LAYER_CONTAINER, focusIsIn, trackPresses } from "./layer.js";
import { useMergedRefs } from "./refs.js";

/** A container's element, for the layers inside it: null until the container has mounted. */
interface Scope {
  el: HTMLElement | null;
  /** Points it at the container's element (null to let go) and tells the layers that wait for it. */
  set: (el: HTMLElement | null) => void;
  subscribe: (listener: () => void) => () => void;
}

function createScope(): Scope {
  const listeners = new Set<() => void>();
  const scope: Scope = {
    el: null,
    set: (el) => {
      scope.el = el;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return scope;
}

// Null outside any container. The value never changes: a context that changed as the container mounts would make React
// throw away server-rendered content inside it that has not hydrated yet, and render it again. A layer that needs the
// element subscribes to it instead.
const LayerScope = createContext<Scope | null>(null);
const noSubscribe = () => () => {};

export interface LayerContainerProps extends HTMLAttributes<HTMLDivElement> {
  /** The container's element. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Keeps the layers opened inside it within its box. It is the containing block of fixed and absolute layers and clips
 * them, so give it a size. Inside it a modal layer covers only the container: what is behind it there becomes inert,
 * and the page keeps scrolling and stays usable. A layer takes focus only when focus was inside the container as it
 * opened, and Escape or a press outside close a layer only when they happen inside the container.
 */
export function LayerContainer({ ref, style, children, ...rest }: LayerContainerProps) {
  const [scope] = useState(createScope);
  const merged = useMergedRefs(scope.set, ref);
  useEffect(() => trackPresses(), []);
  const box: CSSProperties = { contain: "layout paint", overflow: "clip", ...style };
  return (
    <LayerScope.Provider value={scope}>
      <div {...rest} {...{ [LAYER_CONTAINER]: "" }} ref={merged} style={box}>
        {children}
      </div>
    </LayerScope.Provider>
  );
}

/**
 * The element of the layer container this component renders in: undefined when it renders in the page itself, and null
 * for the first commit of a container that mounts with it.
 */
export function useLayerScope(): HTMLElement | null | undefined {
  const scope = useContext(LayerScope);
  return useSyncExternalStore(
    scope?.subscribe ?? noSubscribe,
    () => (scope ? scope.el : undefined),
    () => (scope ? null : undefined),
  );
}

/**
 * Whether a layer that opens now may move focus into itself: always in the page, and in a layer container only when
 * focus was inside the container as it opened. Decided once each time `open` turns true, so it holds while the layer
 * stays open. A layer that opens with its container (open from the start) never takes focus.
 */
export function useLayerFocus(open: boolean): boolean {
  const scope = useContext(LayerScope);
  // Worked out while rendering, so a focus manager that acts on its first commit already knows.
  const decide = () => ({ open, may: !open || !scope || focusIsIn(scope.el) });
  const [decided, setDecided] = useState(decide);
  if (decided.open !== open) setDecided(decide());
  return decided.may;
}
