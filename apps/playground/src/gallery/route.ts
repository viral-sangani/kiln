import { useEffect, useState } from "react";
import { CATEGORIES, type CategoryId, type Demo } from "../demos";

/**
 * A page of the playground. The address keeps it after "#/" (#/components, #/charts, #/charts/line-chart), so the built
 * site works from any static host and every page can be linked to. "home" is the start page (#/): the Copy prompt hero with
 * the catalog's index below it; "components" is the same page, scrolled to the catalog.
 */
export type Route =
  | { page: "home" }
  | { page: "components" }
  | { page: "tokens" }
  | { page: "all" }
  | { page: "category"; category: CategoryId }
  | { page: "component"; category: CategoryId; slug: string };

const isCategory = (id: string): id is CategoryId => CATEGORIES.some((c) => c.id === id);

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** The address of a page, e.g. "#/charts/line-chart". */
export function hrefOf(route: Route): string {
  switch (route.page) {
    case "home":
      return "#/";
    case "components":
      return "#/components";
    case "tokens":
      return "#/tokens";
    case "all":
      return "#/all";
    case "category":
      return `#/${route.category}`;
    case "component":
      return `#/${route.category}/${route.slug}`;
  }
}

/**
 * The page an address names. Null for a hash that is not a page, such as a demo's placeholder link ("#inbox"), which
 * leaves the page as it is. On first load, the anchors from before the playground had pages ("#charts",
 * "#charts-line-chart", "#tokens") still land on the right page.
 */
export function routeFrom(href: string, demos: Demo[], firstLoad: boolean): Route | null {
  const at = href.indexOf("#");
  // No hash at all: the start page (also where Back from the first page lands).
  if (at < 0) return { page: "home" };
  const hash = decode(href.slice(at + 1));
  if (hash.startsWith("/")) {
    const [first = "", second] = hash.slice(1).split("/");
    if (first === "components") return { page: "components" };
    if (first === "tokens") return { page: "tokens" };
    if (first === "all") return { page: "all" };
    if (!isCategory(first)) return { page: "home" };
    if (second && demos.some((d) => d.category === first && d.slug === second)) return { page: "component", category: first, slug: second };
    return { page: "category", category: first };
  }
  if (!firstLoad) return null;
  if (hash === "tokens") return { page: "tokens" };
  if (isCategory(hash)) return { page: "category", category: hash };
  const demo = demos.find((d) => `${d.category}-${d.slug}` === hash);
  return demo ? { page: "component", category: demo.category, slug: demo.slug } : { page: "home" };
}

/** The current page, following the address. */
export function useRoute(demos: Demo[]): Route {
  const [route, setRoute] = useState<Route>(() => {
    const first = routeFrom(location.href, demos, true) ?? { page: "home" };
    // An old-style anchor becomes the page's own address, so Back and sharing work from here on.
    if (location.hash && !location.hash.startsWith("#/")) history.replaceState(history.state, "", hrefOf(first));
    return first;
  });
  useEffect(() => {
    const onChange = () => {
      const next = routeFrom(location.href, demos, false);
      if (next) setRoute(next);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, [demos]);
  return route;
}
