import { lazy } from "react";
import type { ThemeDemos } from "../demos";
import type { Route } from "./route";

/*
 * Each kind of page is its own chunk, so opening one doesn't load the others. Its data comes with it: a page renders
 * from the demo lists (demos/index.ts) alone, and its live examples load on their own (Live.tsx).
 */
const Overview = lazy(() => import("./Overview").then((m) => ({ default: m.Overview })));
const CategoryPage = lazy(() => import("./CategoryPage").then((m) => ({ default: m.CategoryPage })));
const ComponentPage = lazy(() => import("./ComponentPage").then((m) => ({ default: m.ComponentPage })));
const TokensPage = lazy(() => import("./Tokens").then((m) => ({ default: m.TokensPage })));
const AllPage = lazy(() => import("./AllPage").then((m) => ({ default: m.AllPage })));
const NotFoundPage = lazy(() => import("./NotFoundPage").then((m) => ({ default: m.NotFoundPage })));

/** The page an address names. Suspends until its code is there. */
export function Page({ route, theme }: { route: Route; theme: ThemeDemos }) {
  switch (route.page) {
    case "home":
    case "components":
      return <Overview theme={theme} />;
    case "all":
      return <AllPage theme={theme} />;
    case "tokens":
      return <TokensPage theme={theme} />;
    case "category":
      return <CategoryPage theme={theme} category={route.category} />;
    case "component": {
      const demo = theme.demos.find((d) => d.category === route.category && d.slug === route.slug);
      return demo ? <ComponentPage theme={theme} demo={demo} /> : <NotFoundPage theme={theme} />;
    }
    case "not-found":
      return <NotFoundPage theme={theme} />;
  }
}
