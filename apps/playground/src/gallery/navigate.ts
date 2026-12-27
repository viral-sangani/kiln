import { createContext, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { addressOf, type Address } from "./route";

/*
 * Moving between pages. Every page is a real address, built ahead of time. A link to one is a plain <a href>, so it
 * works without this script, in a new tab and for a crawler; `followLinks` turns an ordinary click on it into a move
 * within the page that is already open, which loads only what the next one needs.
 *
 * Back and Forward return to where the reader was: each history entry keeps its scroll position (`keepScroll`), and the
 * page puts it back once it has rendered (page-change.ts). A tab left open across a deploy, whose files are gone, loads
 * the page afresh once instead of breaking (`reloadOnStaleFiles`).
 */

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

/** How the reader reached the page on show: a link or `navigate` ("push"), Back or Forward ("pop"), or a first load. */
let lastMove: "load" | "push" | "pop" = "load";

/** The scroll position the current history entry was left at, or null for a new entry. */
export function savedScroll(): number | null {
  const state: unknown = history.state;
  return state && typeof state === "object" && typeof (state as { scroll?: unknown }).scroll === "number" ? (state as { scroll: number }).scroll : null;
}

/** How the page on show was reached (see `lastMove`). */
export const moveKind = () => lastMove;

/** Records where the current entry is scrolled to, so Back can return there. */
const rememberScroll = () => {
  if (typeof history === "undefined") return;
  history.replaceState({ ...(history.state as object | null), scroll: Math.round(window.scrollY) }, "");
};

/** Goes to one of the site's addresses. `replace` leaves no step for Back, for a change that isn't a new page. */
export function navigate(href: string, { replace = false } = {}) {
  if (replace) history.replaceState(history.state, "", href);
  else {
    rememberScroll();
    history.pushState(null, "", href);
    lastMove = "push";
  }
  changed();
}

/**
 * Takes over scrolling on Back and Forward from the browser, which would scroll before the page it returns to has
 * rendered. Returns a function that stops it.
 */
export function keepScroll(): () => void {
  history.scrollRestoration = "manual";
  let timer: number | undefined;
  const onScroll = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(rememberScroll, 120);
  };
  const onPop = () => {
    lastMove = "pop";
  };
  // Also on the way out, so a reload or a visit elsewhere and Back finds the position.
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pagehide", rememberScroll);
  window.addEventListener("popstate", onPop);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pagehide", rememberScroll);
    window.removeEventListener("popstate", onPop);
  };
}

const RELOADED = "kiln-reloaded-for";
let reloading = false;

/** True once the page is loading afresh for stale files: what failed to load can wait for it, instead of failing. */
export const reloadingForStaleFiles = () => reloading;

/**
 * A tab opened before a deploy asks for code files that no longer exist. When one fails to load, the page loads afresh
 * from its address, once: a second failure for the same address is a real problem, and stays on screen.
 */
export function reloadOnStaleFiles(): () => void {
  const reload = (event?: Event) => {
    let last: string | null = null;
    try {
      last = sessionStorage.getItem(RELOADED);
      if (last === location.href) return;
      sessionStorage.setItem(RELOADED, location.href);
    } catch {
      return; // Without storage there is no way to tell a second failure from the first.
    }
    event?.preventDefault();
    reloading = true;
    location.reload();
  };
  // Vite announces a failed dynamic import of a module or its styles.
  const onPreloadError = (event: Event) => reload(event);
  const onRejection = (event: PromiseRejectionEvent) => {
    const message = String((event.reason as Error | undefined)?.message ?? event.reason);
    if (/dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(message)) reload(event);
  };
  window.addEventListener("vite:preloadError", onPreloadError);
  window.addEventListener("unhandledrejection", onRejection);
  // A page that loaded is fine: forget the last reload, so the next deploy gets its one too.
  const settle = window.setTimeout(() => {
    try {
      sessionStorage.removeItem(RELOADED);
    } catch {}
  }, 10_000);
  return () => {
    window.clearTimeout(settle);
    window.removeEventListener("vite:preloadError", onPreloadError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}

/**
 * The path a page is rendered for where there is no `location`: on the server, and while its ready-made HTML hydrates
 * (the HTML was built for this path, which can differ from the address: /404.html answers for every unknown one).
 */
export const InitialPath = createContext<string | null>(null);

/**
 * The page and theme in the address, following it. The next page renders as a transition: the one on show stays until
 * the next one's code is there, instead of a blank, and `pending` is true meanwhile.
 */
export function useAddress(): Address & { pending: boolean } {
  const initial = useContext(InitialPath);
  const [path, setPath] = useState(() => initial ?? location.pathname);
  const [pending, startTransition] = useTransition();
  const current = useRef(path);
  useEffect(() => {
    // Only a new path is a move: a render for nothing would reach previews whose HTML is still being taken over.
    const follow = () => {
      if (location.pathname === current.current) return;
      current.current = location.pathname;
      startTransition(() => setPath(location.pathname));
    };
    listeners.add(follow);
    window.addEventListener("popstate", follow);
    follow();
    return () => {
      listeners.delete(follow);
      window.removeEventListener("popstate", follow);
    };
  }, []);
  const address = useMemo(() => addressOf(path), [path]);
  return { ...address, pending };
}

const IN_A_PREVIEW = "[data-kiln-stage], [data-kiln-stage-layer]";

/** The link an event happened on, if it leads to another of the site's own pages, outside a preview. */
function pageLink(target: EventTarget | null): URL | null {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || link.closest(IN_A_PREVIEW) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return null;
  return addressOf(url.pathname).route.page === "not-found" ? null : url;
}

/** Follows ordinary clicks on links to the site's own pages (see the top of this file). Returns a function that stops it. */
export function followLinks(doc: Document = document, prepare?: (url: URL) => void): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    const here = url.pathname === location.pathname && url.search === location.search;
    // A demo's own links are examples ("/pricing"): they go nowhere here.
    if (link.closest(IN_A_PREVIEW)) {
      if (!here) event.preventDefault();
      return;
    }
    if ((link.target && link.target !== "_self") || link.hasAttribute("download") || (here && url.hash)) return;
    // A file the site serves (the license notices) isn't a page: let the browser open it.
    if (addressOf(url.pathname).route.page === "not-found") return;
    event.preventDefault();
    if (!here) navigate(`${url.pathname}${url.search}${url.hash}`);
    else changed();
  };
  // Pointing at or focusing a link starts loading the next page's code, so a click finds it there.
  const onIntent = (event: Event) => {
    const url = prepare && pageLink(event.target);
    if (url) prepare(url);
  };
  doc.addEventListener("click", onClick);
  doc.addEventListener("pointerover", onIntent, { passive: true });
  doc.addEventListener("focusin", onIntent);
  doc.addEventListener("touchstart", onIntent, { passive: true });
  return () => {
    doc.removeEventListener("click", onClick);
    doc.removeEventListener("pointerover", onIntent);
    doc.removeEventListener("focusin", onIntent);
    doc.removeEventListener("touchstart", onIntent);
  };
}
