"use client";

// A box that keeps the layers opened inside it: a live preview, a phone mock-up, an embedded panel. Menus, popovers,
// tooltips, select lists, dialogs, drawers, sheets, the command palette and toasts opened inside it stay inside its
// box instead of covering the page. layer.ts finds it (layerHost mounts layers in it, useLayerDismiss reads Escape and
// presses in it); modal.ts opens modal layers in it without making the page inert. Core is not a Tailwind source, so
// its styles are inline.

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { LAYER_CONTAINER, focusIsIn, trackPresses } from "./layer.js";
import { useMergedRefs } from "./refs.js";

// The container's element: undefined outside any container, null while the container is mounting. It is state, not a
// ref, so a layer that opens with its container hears when the element exists.
const LayerScope = createContext<HTMLElement | null | undefined>(undefined);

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
  const [own, setOwn] = useState<HTMLDivElement | null>(null);
  const merged = useMergedRefs(setOwn, ref);
  useEffect(() => trackPresses(), []);
  const box: CSSProperties = { contain: "layout paint", overflow: "clip", ...style };
  return (
    <LayerScope.Provider value={own}>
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
  return useContext(LayerScope);
}

/**
 * Whether a layer that opens now may move focus into itself: always in the page, and in a layer container only when
 * focus was inside the container as it opened. Decided once each time `open` turns true, so it holds while the layer
 * stays open. A layer that opens with its container (open from the start) never takes focus.
 */
export function useLayerFocus(open: boolean): boolean {
  const scope = useContext(LayerScope);
  const decided = useRef<boolean | null>(null);
  // Worked out while rendering, so a focus manager that acts on its first commit already knows.
  if (!open) decided.current = null;
  else if (decided.current === null) decided.current = scope === undefined || focusIsIn(scope);
  return decided.current ?? true;
}
