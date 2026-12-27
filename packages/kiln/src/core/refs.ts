"use client";

// One element, several refs: a component that needs its own element and also hands it to the caller's `ref`. Never
// spread a caller's `ref` over the component's own: it replaces it, and what the component does with the element stops.
// Tested in packages/kiln/test/refs.test.tsx.

import { useCallback, type Ref, type RefCallback } from "react";

/** Points a ref at an element (null to let go): fills a ref object, calls a ref function and returns its cleanup. */
export function assignRef<T>(ref: Ref<T> | undefined, node: T | null): void | (() => void) {
  if (typeof ref === "function") return ref(node) as void | (() => void);
  if (ref) ref.current = node;
}

/**
 * One ref for an element that several refs should hold: the component's own and the caller's, say
 * `ref={useMergedRefs(own, ref)}`. It stays the same function while the refs do, so the element isn't let go and taken
 * up again on every render. Like React, it runs a ref function's own cleanup if it returned one, and otherwise calls it
 * with null.
 */
export function useMergedRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return useCallback((node: T | null) => {
    if (node === null) return;
    const cleanups = refs.map((ref) => assignRef(ref, node));
    return () =>
      refs.forEach((ref, i) => {
        const cleanup = cleanups[i];
        if (typeof cleanup === "function") cleanup();
        else assignRef(ref, null);
      });
    // The refs are the whole list of what this depends on, one entry each.
  }, refs);
}
