import { lazy, useState, type ComponentType } from "react";
import { loadExample, type ThemeDemos } from "../demos";
import { demosIn } from "./meta";
import { reloadingForStaleFiles } from "./navigate";
import { addressOf, type Route } from "./route";

/*
 * Each kind of page is its own chunk, so opening one doesn't load the others. Its data comes with it: a page renders
 * from the demo lists (demos/index.ts) alone, and its live examples load on their own (Live.tsx). `preparePage` starts
 * loading what a page needs before the reader gets there: navigate.ts calls it when a link is pointed at or focused.
 */

type PageProps = { theme: ThemeDemos } & Record<string, unknown>;

/** Loaders by page, each returning the page's component. Calling one again costs nothing. */
const LOADERS = {
  start: () => import("./Start").then((m) => m.Start),
  overview: () => import("./Overview").then((m) => m.Overview),
  category: () => import("./CategoryPage").then((m) => m.CategoryPage),
  blocks: () => import("./BlocksPage").then((m) => m.BlocksPage),
  component: () => import("./ComponentPage").then((m) => m.ComponentPage),
  tokens: () => import("./Tokens").then((m) => m.TokensPage),
  all: () => import("./AllPage").then((m) => m.AllPage),
  notFound: () => import("./NotFoundPage").then((m) => m.NotFoundPage),
} as const;

/** Pages whose code has arrived, by loader: they render at once, without suspending. */
const arrived = new Map<() => Promise<unknown>, ComponentType<PageProps>>();
const remember = async (load: () => Promise<unknown>) => {
  // A deploy removed the file and the page is loading afresh (navigate.ts): the page on show stays until then. Vite's
  // loader then resolves with nothing rather than failing.
  const wait = () => new Promise<never>(() => {});
  let page: ComponentType<PageProps> | undefined;
  try {
    page = (await load()) as ComponentType<PageProps> | undefined;
  } catch (error) {
    if (reloadingForStaleFiles()) return wait();
    throw error;
  }
  if (!page) {
    if (reloadingForStaleFiles()) return wait();
    throw new Error("Kiln: a page's code did not load.");
  }
  arrived.set(load, page);
  return page;
};

/** A page's component. It suspends only if its code hasn't arrived when it first renders (and keeps what it picked). */
function pageOf(load: () => Promise<unknown>) {
  const Lazy = lazy(async () => ({ default: await remember(load) }));
  return function LoadedPage(props: PageProps) {
    const [Picked] = useState(() => arrived.get(load) ?? Lazy);
    return <Picked {...props} />;
  };
}
const Start = pageOf(LOADERS.start);
const Overview = pageOf(LOADERS.overview);
const CategoryPage = pageOf(LOADERS.category);
const BlocksPage = pageOf(LOADERS.blocks);
const ComponentPage = pageOf(LOADERS.component);
const TokensPage = pageOf(LOADERS.tokens);
const AllPage = pageOf(LOADERS.all);
const NotFoundPage = pageOf(LOADERS.notFound);

/** The loader of the page an address names. */
function loaderOf(route: Route, theme: ThemeDemos) {
  switch (route.page) {
    case "start":
      return LOADERS.start;
    case "home":
    case "components":
      return LOADERS.overview;
    case "all":
      return LOADERS.all;
    case "tokens":
      return LOADERS.tokens;
    case "category":
      return route.category === "blocks" ? LOADERS.blocks : LOADERS.category;
    case "component":
      return theme.demos.some((d) => d.category === route.category && d.slug === route.slug) ? LOADERS.component : LOADERS.notFound;
    case "not-found":
      return LOADERS.notFound;
  }
}

/** How many of a category's previews to load ahead: about a phone's first screen. The rest load as they near it. */
const AHEAD = 4;
const prepared = new Set<string>();

/**
 * Starts loading the code of the page at `url` and of the previews it opens with, so following the link shows it at
 * once. Errors are left for the move itself to meet.
 */
export function preparePage(url: URL) {
  const { theme, route } = addressOf(url.pathname);
  const key = `${theme.id} ${url.pathname}`;
  if (prepared.has(key)) return;
  prepared.add(key);
  const quiet = (promise: Promise<unknown> | undefined) => void promise?.catch(() => prepared.delete(key));
  quiet(loaderOf(route, theme)());
  if (route.page === "component") {
    const demo = theme.demos.find((d) => d.category === route.category && d.slug === route.slug);
    if (demo) quiet(loadExample(theme.id, demo));
  } else if (route.page === "category" && route.category !== "blocks") {
    for (const demo of demosIn(theme, route.category).slice(0, AHEAD)) quiet(loadExample(theme.id, demo));
  }
  quiet(theme.stylesheet?.());
}

/**
 * Loads what the page at `path` shows first: its code, and the preview it opens with. The site awaits it before taking
 * over the page's ready-made HTML, so that happens in one pass (main.tsx).
 */
export async function loadPage(path: string) {
  const { theme, route } = addressOf(path);
  const waits: Promise<unknown>[] = [remember(loaderOf(route, theme))];
  if (route.page === "component") {
    const demo = theme.demos.find((d) => d.category === route.category && d.slug === route.slug);
    if (demo) waits.push(loadExample(theme.id, demo));
  } else if (route.page === "category" && route.category === "blocks") {
    // The block the page's HTML shows: the address's own choice applies once the page is live.
    const { blocksOf, initialSelection } = await import("./block-groups");
    const blocks = blocksOf(theme);
    const { slug } = initialSelection(blocks, "");
    const block = blocks.find((b) => b.slug === slug) ?? blocks[0];
    if (block) waits.push(loadExample(theme.id, block));
  }
  if (route.page === "component" || (route.page === "category" && route.category === "blocks")) waits.push(Promise.resolve(theme.stylesheet?.()));
  await Promise.all(waits);
}

/** The page an address names. Suspends until its code is there. */
export function Page({ route, theme }: { route: Route; theme: ThemeDemos }) {
  switch (route.page) {
    case "start":
      return <Start theme={theme} />;
    case "home":
    case "components":
      return <Overview theme={theme} />;
    case "all":
      return <AllPage theme={theme} />;
    case "tokens":
      return <TokensPage theme={theme} />;
    case "category":
      return route.category === "blocks" ? <BlocksPage theme={theme} /> : <CategoryPage theme={theme} category={route.category} />;
    case "component": {
      const demo = theme.demos.find((d) => d.category === route.category && d.slug === route.slug);
      return demo ? <ComponentPage theme={theme} demo={demo} /> : <NotFoundPage theme={theme} />;
    }
    case "not-found":
      return <NotFoundPage theme={theme} />;
  }
}
