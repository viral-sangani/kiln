import type { ThemeDemos } from "../demos";
import { categoryOf } from "./meta";
import type { Route } from "./route";

/** The title a page gives the browser tab, a search result and a shared link. */
export function titleOf(route: Route, theme: ThemeDemos): string {
  switch (route.page) {
    case "home":
      return "Kiln";
    case "components":
      return "Components · Kiln";
    case "tokens":
      return "Tokens · Kiln";
    case "all":
      return "All demos · Kiln";
    case "category":
      return `${categoryOf(route.category).label} · Kiln`;
    case "component": {
      const demo = theme.demos.find((d) => d.slug === route.slug && d.category === route.category);
      return `${demo?.name ?? route.slug} · ${categoryOf(route.category).label} · Kiln`;
    }
    case "not-found":
      return "Page not found · Kiln";
  }
}
