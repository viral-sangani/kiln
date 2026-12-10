import porcelainMeta from "@kiln/ui/porcelain/theme.json";
import { porcelainDemos } from "./porcelain";
import type { ThemeDemos } from "./types";

export { CATEGORIES, type CategoryId, type Demo, type ThemeDemos, type ThemeMeta } from "./types";

/** Every theme the playground shows. To add one: its descriptor, a demo for every component and block it ships,
 * and a Tailwind entry in src/styles/<theme>.css. */
export const THEMES: ThemeDemos[] = [
  { id: "porcelain", meta: porcelainMeta, demos: porcelainDemos, stylesheet: () => import("../styles/porcelain.css") },
];

/** The theme named by `?theme=` in the address, or the first one. */
export function themeFromUrl(search = typeof location === "undefined" ? "" : location.search): ThemeDemos {
  const id = new URLSearchParams(search).get("theme");
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
