import { CATEGORIES, THEMES, themeOf, type CategoryId, type ThemeDemos } from "../demos";
import retiredThemes from "./retired-themes.json";

/**
 * A page of the site. "home" is the start page: the Copy prompt hero with the catalog's index below it; "components" is
 * the same page, scrolled to the catalog. "not-found" is any address that names no page, component or block.
 */
export type Route =
  | { page: "start" }
  | { page: "home" }
  | { page: "components" }
  | { page: "tokens" }
  | { page: "all" }
  | { page: "category"; category: CategoryId }
  | { page: "component"; category: CategoryId; slug: string }
  | { page: "not-found" };

/** Where the reader is: a page, with its previews in one of Kiln's themes. */
export interface Address {
  theme: ThemeDemos;
  route: Route;
}

const isCategory = (id: string): id is CategoryId => CATEGORIES.some((c) => c.id === id);

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/**
 * The address of a page: "/", "/charts", "/charts/line-chart". The first theme's pages are at the root; another theme's
 * are the same pages under its id ("/glass/charts/line-chart"). `theme` is required, so a link never drops the reader's
 * theme by accident: pass the page's own.
 */
export function hrefOf(route: Route, theme: Pick<ThemeDemos, "id">): string {
  const root = theme.id === THEMES[0]!.id ? "" : `/${theme.id}`;
  switch (route.page) {
    case "start":
      return "/";
    case "home":
      return root || "/sdk";
    case "not-found":
      return root || "/";
    case "components":
    case "tokens":
    case "all":
      return `${root}/${route.page}`;
    case "category":
      return `${root}/${route.category}`;
    case "component":
      return `${root}/${route.category}/${route.slug}`;
  }
}

/** The page and theme a path names. A trailing slash doesn't matter. */
export function addressOf(pathname: string): Address {
  const parts = pathname.split("/").filter(Boolean).map(decode);
  const other = THEMES.slice(1).find((theme) => theme.id === parts[0]);
  if (other) parts.shift();
  const theme = other ?? THEMES[0]!;
  const [first, second, ...rest] = parts;
  const route = ((): Route => {
    if (rest.length) return { page: "not-found" };
    if (first === undefined) return { page: other ? "home" : "start" };
    if (!other && first === "sdk" && second === undefined) return { page: "home" };
    if (second === undefined) {
      if (first === "components" || first === "tokens" || first === "all") return { page: first };
      return isCategory(first) ? { page: "category", category: first } : { page: "not-found" };
    }
    const known = isCategory(first) && theme.demos.some((d) => d.category === first && d.slug === second);
    return known ? { page: "component", category: first, slug: second } : { page: "not-found" };
  })();
  return { theme, route };
}

/**
 * Where an address from before the site had real pages went, or null for one that is still right. The old ones kept
 * the page after "#" and the theme in the query: "/?theme=glass#/charts/line-chart", "/#charts-line-chart".
 */
export function movedTo({ pathname, search, hash }: Pick<Location, "pathname" | "search" | "hash">): string | null {
  const query = new URLSearchParams(search);
  const named = query.get("theme");
  let path = pathname;
  // The static host redirects these old theme URLs. Match that behaviour during
  // development and when a bookmarked page is opened from a cached copy.
  const prefix = pathname.split("/")[1];
  const retired = prefix && retiredThemes.includes(prefix) && themeOf(prefix).id !== prefix;
  if (retired) {
    const rest = pathname.slice(prefix.length + 1);
    path = !rest || rest === "/" ? "/sdk" : rest;
  }
  if (pathname === "/" && hash.length > 1) {
    const old = decode(hash.slice(1));
    if (old.startsWith("/")) path = old;
    else if (old === "tokens" || isCategory(old)) path = `/${old}`;
    else {
      const demo = THEMES[0]!.demos.find((d) => `${d.category}-${d.slug}` === old);
      if (demo) path = `/${demo.category}/${demo.slug}`;
    }
  }
  if (named === null && path === pathname && !hash.startsWith("#/")) return null;
  query.delete("theme");
  const { theme, route } = addressOf(path);
  const at = hrefOf(route.page === "start" && named !== null ? { page: "home" } : route, named === null ? theme : themeOf(named));
  return `${at}${query.size ? `?${query}` : ""}${retired ? hash : ""}`;
}
