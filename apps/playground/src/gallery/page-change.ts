import { useEffect, useRef } from "react";
import type { ThemeDemos } from "../demos";
import { titleOf } from "./head";
import { hrefOf, type Route } from "./route";

/**
 * After a move to another page: back to the top, the tab's title, and focus on the new page's heading, so a screen
 * reader announces where it landed and Tab starts from there. The first page keeps focus where the browser puts it.
 */
export function usePageChange(route: Route, theme: ThemeDemos) {
  const key = `${route.page} ${hrefOf(route, theme)}`;
  const first = useRef(true);
  useEffect(() => {
    document.title = titleOf(route, theme);
    // /components is the home page's catalog: bring it under the header and move focus to its heading, on a first
    // load too, so a shared link lands there.
    if (route.page === "components") {
      first.current = false;
      const catalog = document.getElementById("catalog-title");
      catalog?.scrollIntoView({ block: "start" });
      catalog?.focus({ preventScroll: true });
      return;
    }
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    document.getElementById("page-title")?.focus({ preventScroll: true });
    // `key` stands for the route: a new route object with the same address is the same page.
  }, [key, theme]);
}
