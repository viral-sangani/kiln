"use client";

// One event, two handlers: the caller's from props and the component's own. The caller's runs first, and calling
// `preventDefault()` in it skips the component's, so an app can take over a key or a click it needs.

/** Runs the caller's handler, then the component's own unless the caller called `preventDefault()`. */
export function composeHandlers<E extends { defaultPrevented: boolean }>(theirs: ((event: E) => void) | undefined, ours: ((event: E) => void) | undefined): (event: E) => void {
  return (event) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours?.(event);
  };
}
