import type { Demo } from "../types";
import { porcelainDemos } from "../porcelain";

/*
 * Liquid Glass ships Porcelain's components and blocks under its own import path (@kilnui/react/glass), restyled by its
 * tokens, so it has the same items with the same names and props. Its demos are Porcelain's, unchanged: on a Glass
 * stage they render in glass, and scripts/catalog.mjs rewrites each example's imports to @kilnui/react/glass. A component
 * that needs its own demo in glass gets one here: glass/<category>/<slug>.tsx, with its entry in `own`.
 */
const own: Demo[] = [];

export const glassDemos: Demo[] = porcelainDemos.map((demo) => own.find((d) => d.slug === demo.slug && d.category === demo.category) ?? demo);
