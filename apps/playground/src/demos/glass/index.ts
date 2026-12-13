import type { Demo } from "../types";
import { porcelainDemos } from "../porcelain";

/*
 * Liquid Glass ships Porcelain's components and blocks under its own import path (@kiln/ui/glass), restyled by its
 * tokens, so it has the same 291 items with the same names and props. Its demos are Porcelain's, unchanged: under
 * src/styles/glass.css they render in glass, and scripts/catalog.mjs rewrites each example's imports to @kiln/ui/glass.
 * A component that later looks or behaves differently in glass gets its own demo here, replacing Porcelain's by slug.
 */
const own: Demo[] = [];

export const glassDemos: Demo[] = porcelainDemos.map((demo) => own.find((d) => d.slug === demo.slug && d.category === demo.category) ?? demo);
