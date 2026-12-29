import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { App } from "./App";
import { THEMES, type ThemeDemos } from "./demos";
import { blocksOf, initialSelection } from "./gallery/block-groups";
import { everyRoute, headOf, type Head } from "./gallery/head";
export { SITE } from "./gallery/head";
import { InitialPath } from "./gallery/navigate";
import { addressOf, hrefOf } from "./gallery/route";

/*
 * The site on the server, for the build (scripts/build.mjs): every page rendered to HTML ahead of time. A page waits
 * for everything it shows, previews included, so its HTML is the page as it will look, without a loading state.
 */

export interface BuiltPage {
  /** The address, e.g. "/glass/charts/line-chart". */
  path: string;
  /** The theme the page's previews wear. */
  theme: string;
  /** "home", "category", "component" ... */
  kind: string;
  /** The page's own module, as the build's manifest names it, for preloading. */
  module: string;
  /** For a component page, its demo's file under src/demos ("porcelain/charts/line-chart.tsx"); for a category, those it shows first. */
  demos: string[];
  head: Head;
}

/** The first theme's id: its pages are at the root, and it has no stylesheet of its own to load. */
export const BASE_THEME = THEMES[0]!.id;

/** Every theme's id. */
export const THEME_IDS = THEMES.map((theme) => theme.id);

/** Each kind of page's module (gallery/pages.tsx loads them). */
const MODULES: Record<string, string> = {
  start: "src/gallery/Start.tsx",
  home: "src/gallery/Overview.tsx",
  components: "src/gallery/Overview.tsx",
  category: "src/gallery/CategoryPage.tsx",
  blocks: "src/gallery/BlocksPage.tsx",
  component: "src/gallery/ComponentPage.tsx",
  tokens: "src/gallery/Tokens.tsx",
  all: "src/gallery/AllPage.tsx",
  "not-found": "src/gallery/NotFoundPage.tsx",
};

/** The demo's own example file, or Porcelain's when its theme wears Porcelain's demos (demos/examples.tsx). */
const fileOf = (theme: string, category: string, slug: string, own: Set<string>) => {
  const mine = `${theme}/${category}/${slug}.tsx`;
  return own.has(mine) ? mine : `${BASE_THEME}/${category}/${slug}.tsx`;
};

/** A category page's previews in the order it shows them; the Blocks page shows one at a time, so only that one. */
function shownFirst(theme: ThemeDemos, category: string) {
  if (category !== "blocks") return theme.demos.filter((d) => d.category === category);
  const blocks = blocksOf(theme);
  const { slug } = initialSelection(blocks, "");
  return blocks.filter((d) => d.slug === slug);
}

/** Every page the build writes, with what its <head> needs. `own` lists the example files that exist. */
export function pages(own: string[]): BuiltPage[] {
  const files = new Set(own);
  const list = everyRoute().map(({ theme, route }) => {
    const demos =
      route.page === "component"
        ? [fileOf(theme.id, route.category, route.slug, files)]
        : route.page === "category"
          ? shownFirst(theme, route.category).map((d) => fileOf(theme.id, d.category, d.slug, files))
          : [];
    return { path: hrefOf(route, theme), theme: theme.id, kind: route.page, module: MODULES[route.page === "category" && route.category === "blocks" ? "blocks" : route.page]!, demos, head: headOf(route, theme) };
  });
  // Answers every address that names nothing (404.html); built for the first theme, and moved to the address's own once live.
  const notFound = addressOf("/404");
  return [...list, { path: "/404", theme: notFound.theme.id, kind: "not-found", module: MODULES["not-found"]!, demos: [], head: headOf(notFound.route, notFound.theme) }];
}

/** The page at `path`, as HTML. */
export async function render(path: string): Promise<string> {
  const { prelude } = await prerender(
    <StrictMode>
      <InitialPath value={path}>
        <App />
      </InitialPath>
    </StrictMode>,
    // One piece: without it React sends fallbacks for large boundaries, to fill in with a script.
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  );
  return new Response(prelude).text();
}
