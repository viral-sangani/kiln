import { CATEGORIES, THEMES, type ThemeDemos } from "../demos";
import { categoryOf, demosIn } from "./meta";
import { hrefOf, type Route } from "./route";

/*
 * What a page says about itself: its title, description and canonical address, for the browser tab, a search result,
 * a shared link and the build (scripts/build.mjs writes them into each page's <head>). The live site's address is SITE;
 * the share image is one per theme, /share/<theme>.png, 1200 by 630.
 */

/** The public site, for canonical addresses, the sitemap and share images. */
export const SITE = "https://kiln.sidemaxx.ing";

/** The title a page gives the browser tab, a search result and a shared link. */
export function titleOf(route: Route, theme: ThemeDemos): string {
  // Another theme's pages say which theme, so two tabs of the same page can be told apart.
  const own = theme.id === THEMES[0]!.id ? "" : ` · ${theme.meta.name}`;
  switch (route.page) {
    case "start":
      return "Kiln · UI SDK and Studio";
    case "home":
      return own ? `Kiln${own}` : "Kiln: UI your coding agent can find";
    case "components":
      return `Components${own} · Kiln`;
    case "tokens":
      return `Tokens${own} · Kiln`;
    case "all":
      return `All demos${own} · Kiln`;
    case "category":
      return `${categoryOf(route.category).label}${own} · Kiln`;
    case "component": {
      const demo = theme.demos.find((d) => d.slug === route.slug && d.category === route.category);
      return `${demo?.name ?? route.slug} · ${categoryOf(route.category).label}${own} · Kiln`;
    }
    case "not-found":
      return "Page not found · Kiln";
  }
}

const HOME =
  "Kiln is an open source React component kit for React 19 and Tailwind CSS 4, made for coding agents: copy one prompt and your agent finds the component it needs.";

/** One or two plain sentences on what a page holds: a component's own summary, a category's scope. */
export function descriptionOf(route: Route, theme: ThemeDemos): string {
  const look = theme.id === THEMES[0]!.id ? "" : ` In ${theme.meta.name}.`;
  switch (route.page) {
    case "start":
      return "Browse Kiln’s React components and page blocks, or explore design variations with your agent in Kiln Studio.";
    case "home":
      return theme.id === THEMES[0]!.id ? HOME : `${theme.meta.summary} ${HOME}`;
    case "components":
      return `Every Kiln component and block, ${theme.demos.length} in all, by category, live in Light and Dark.${look}`;
    case "tokens":
      return `The design tokens of Kiln's ${theme.meta.name} theme: colour, radius, shadow, type and motion.`;
    case "all":
      return `Every Kiln demo on one page.${look}`;
    case "category": {
      const { about } = categoryOf(route.category);
      return `${about} ${demosIn(theme, route.category).length} live, in Light and Dark.${look}`;
    }
    case "component": {
      const demo = theme.demos.find((d) => d.slug === route.slug && d.category === route.category);
      return `${demo?.summary ?? ""}${look}`.trim();
    }
    case "not-found":
      return "This address names no page of Kiln.";
  }
}

export interface Head {
  title: string;
  description: string;
  /** The page's address on SITE, or null for a page that should not be indexed. */
  canonical: string | null;
  /** The share image's address. */
  image: string;
}

/** Everything a page's <head> says about it. */
export function headOf(route: Route, theme: ThemeDemos): Head {
  const indexed = route.page !== "not-found" && route.page !== "all";
  return {
    title: titleOf(route, theme),
    description: descriptionOf(route, theme),
    canonical: indexed ? `${SITE}${hrefOf(route, theme)}` : null,
    image: `${SITE}/share/${theme.id}.png`,
  };
}

/** Keeps the <head> of a page that is already open in step with the page on show, after a move within the site. */
export function applyHead(head: Head) {
  document.title = head.title;
  const set = (selector: string, attribute: string, value: string | null) => {
    const el = document.head.querySelector(selector);
    if (!el) return;
    if (value === null) el.removeAttribute(attribute);
    else el.setAttribute(attribute, value);
  };
  set('meta[name="description"]', "content", head.description);
  set('meta[property="og:title"]', "content", head.title);
  set('meta[property="og:description"]', "content", head.description);
  set('meta[property="og:image"]', "content", head.image);
  set('meta[property="og:url"]', "content", head.canonical);
  set('link[rel="canonical"]', "href", head.canonical);
}

/** Every page of every theme, as the routes the build renders ahead of time. The not-found page is rendered on its own. */
export function everyRoute(): { theme: ThemeDemos; route: Route }[] {
  return THEMES.flatMap((theme) => {
    const routes: Route[] = [
      ...(theme === THEMES[0] ? [{ page: "start" } as const] : []),
      { page: "home" },
      { page: "components" },
      { page: "tokens" },
      { page: "all" },
      ...CATEGORIES.filter((c) => demosIn(theme, c.id).length > 0).map((c): Route => ({ page: "category", category: c.id })),
      ...theme.demos.map((d): Route => ({ page: "component", category: d.category, slug: d.slug })),
    ];
    return routes.map((route) => ({ theme, route }));
  });
}
