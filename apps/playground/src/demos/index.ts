// By name, so the pages carry these and not the rest of the file (guidance, sources ...).
import { name as glassName, summary as glassSummary, wrapper as glassWrapper } from "@kilnui/react/glass/theme.json";
import { name as porcelainName, summary as porcelainSummary } from "@kilnui/react/porcelain/theme.json";
import { glassDemos } from "./glass";
import { porcelainDemos } from "./porcelain";
import type { ThemeDemos } from "./types";

export { Example, isExampleLoaded, loadExample } from "./examples";
export { CATEGORIES, type CategoryId, type Demo, type DemoEntry, type ThemeDemos, type ThemeMeta } from "./types";

/** Every theme the playground shows, the site's own look (Porcelain) first. To add one: its descriptor, a demo for every
 * component and block it ships, and a stylesheet for its stages in src/styles/<theme>.css. */
export const THEMES: ThemeDemos[] = [
  { id: "porcelain", meta: { name: porcelainName, summary: porcelainSummary }, demos: porcelainDemos },
  { id: "glass", meta: { name: glassName, summary: glassSummary, wrapper: glassWrapper }, demos: glassDemos, stylesheet: () => Promise.all([import("virtual:kiln-stage/glass.css"), import("../styles/glass.css")]) },
];

/** The theme with this id, or the first one (Porcelain) for none or an unknown id. */
export const themeOf = (id: string | null | undefined): ThemeDemos => THEMES.find((theme) => theme.id === id) ?? THEMES[0]!;
