import { createContext, useContext, useEffect, useMemo, useState, useTransition } from "react";
import { addressOf, type Address } from "./route";

/*
 * Moving between pages. Every page is a real address. A link to one is a plain <a href>, so it works without this
 * script, in a new tab and for a crawler; `followLinks` turns an ordinary click on it into a move within the page that
 * is already open, which loads only what the next one needs.
 */

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

/** Goes to one of the site's addresses. `replace` leaves no step for Back, for a change that isn't a new page. */
export function navigate(href: string, { replace = false } = {}) {
  history[replace ? "replaceState" : "pushState"](null, "", href);
  changed();
}

/** The path a page is rendered for where there is no `location`: on the server, and while its HTML hydrates. */
export const InitialPath = createContext<string | null>(null);

/**
 * The page and theme in the address, following it. The next page renders as a transition: the one on show stays until
 * the next one's code is there, instead of a blank, and `pending` is true meanwhile.
 */
export function useAddress(): Address & { pending: boolean } {
  const initial = useContext(InitialPath);
  const [path, setPath] = useState(() => initial ?? location.pathname);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const follow = () => startTransition(() => setPath(location.pathname));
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

/** Follows ordinary clicks on links to the site's own pages (see the top of this file). Returns a function that stops it. */
export function followLinks(doc: Document = document): () => void {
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
  doc.addEventListener("click", onClick);
  return () => doc.removeEventListener("click", onClick);
}
