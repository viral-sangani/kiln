import { useEffect, useLayoutEffect, useRef } from "react";
import type { ThemeDemos } from "../demos";
import { applyHead, headOf } from "./head";
import { moveKind, savedScroll } from "./navigate";
import { hrefOf, type Route } from "./route";

/**
 * After a move to another page: the scroll position, the tab's title and the rest of the <head>, and focus on the new
 * page's heading, so a screen reader announces where it landed and Tab starts from there. The first page keeps focus
 * where the browser puts it.
 *
 * A new page starts at the top. Back and Forward, a reload, and Back from another site return to where the reader left
 * the page (navigate.ts keeps the position in each history entry). /components is the home page scrolled to its catalog.
 */
export function usePageChange(route: Route, theme: ThemeDemos) {
  const key = `${route.page} ${hrefOf(route, theme)}`;
  const first = useRef(true);
  /** Whether this page's position came back from history, so it isn't moved again. */
  const restored = useRef(false);

  // Before paint, so a page returned to never shows at the top first.
  useLayoutEffect(() => {
    const saved = savedScroll();
    restored.current = saved !== null && (first.current || moveKind() === "pop");
    if (restored.current) window.scrollTo({ top: saved! });
    else if (!first.current && route.page !== "components") window.scrollTo({ top: 0 });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    applyHead(headOf(route, theme));
    const wasFirst = first.current;
    first.current = false;
    // On a first load too, so a shared link to /components lands on the catalog.
    if (route.page === "components") {
      const catalog = document.getElementById("catalog-title");
      if (!restored.current) catalog?.scrollIntoView({ block: "start" });
      catalog?.focus({ preventScroll: true });
      return;
    }
    if (!wasFirst) document.getElementById("page-title")?.focus({ preventScroll: true });
    // `key` stands for the route: a new route object with the same address is the same page.
  }, [key, theme]); // eslint-disable-line react-hooks/exhaustive-deps
}
