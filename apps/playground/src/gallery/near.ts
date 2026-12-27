import { createElement, Fragment, use, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/*
 * Previews that wait until they are near the screen. A category page holds up to 35 live previews: a phone should not
 * download and start all of them at once. Its HTML, built ahead of time, has every one of them, so the page is whole
 * from the start, without holes or jumps; only their code waits.
 *
 * - While the page's HTML is taken over (hydration), a waiting preview suspends: React keeps the HTML that is there and
 *   brings it to life once the preview comes within a screen of view.
 * - On a page opened from another one, a waiting preview renders nothing inside its box until then.
 * - A preview whose code has already loaded doesn't wait: Back to a page shows it as it was, at its height.
 *
 * jsdom has no layout, so in tests nothing waits.
 */

const eager = typeof window === "undefined" || typeof IntersectionObserver === "undefined" || /jsdom/i.test(navigator.userAgent);

/** How far ahead of the screen a preview starts loading: one screen's height. */
const AHEAD = "100% 0px";

export interface NearGate {
  open: () => void;
  isOpen: () => boolean;
  subscribe: (listener: () => void) => () => void;
  promise: Promise<void>;
}

function gate(): NearGate {
  let isOpen = false;
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  const listeners = new Set<() => void>();
  return {
    promise,
    isOpen: () => isOpen,
    open() {
      if (isOpen) return;
      isOpen = true;
      resolve();
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** The element itself, or its nearest ancestor that has a box of its own (not `display: contents`). */
function boxOf(node: Element | null): Element | null {
  for (let el = node; el; el = el.parentElement) if (getComputedStyle(el).display !== "contents") return el;
  return null;
}

/**
 * A gate that opens when the element `ref` is put on comes within a screen of view. Put `ref` on an element outside the
 * Suspense boundary the gated content is in (it hydrates first), and the content inside `<NearContent gate>`. With
 * `wait` false (or no layout), the gate is null and nothing waits.
 */
export function useNearGate<T extends Element>(wait: boolean) {
  const ref = useRef<T>(null);
  const [nearGate] = useState(() => (wait && !eager ? gate() : null));
  useLayoutEffect(() => {
    if (!nearGate || nearGate.isOpen()) return;
    const box = boxOf(ref.current);
    if (!box) return nearGate.open();
    // Already in reach: open before the browser paints, so a page opened from another one shows it straight away.
    const { top, bottom } = box.getBoundingClientRect();
    if (bottom >= -innerHeight && top <= innerHeight * 2) return nearGate.open();
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        nearGate.open();
      },
      { rootMargin: AHEAD },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [nearGate]);
  return { ref, gate: nearGate };
}

const noSubscribe = () => () => {};

/** Renders `children` once `gate` is open (see the top of this file). Put it inside the Suspense boundary. */
export function NearContent({ gate: nearGate, children }: { gate: NearGate | null; children: ReactNode }) {
  // False while this boundary's HTML is being taken over, true in a render of its own.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  // The same both ways: on the server there is no gate, and a hydrating boundary must read the gate itself.
  const isOpen = () => nearGate?.isOpen() ?? true;
  const open = useSyncExternalStore(nearGate?.subscribe ?? noSubscribe, isOpen, isOpen);
  if (open) return createElement(Fragment, null, children);
  if (!hydrated) use(nearGate!.promise);
  return null;
}
