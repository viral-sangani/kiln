import type { ComponentType } from "react";

/**
 * Every demo's example file, by path ("./porcelain/charts/line-chart.tsx"), each loading on its own. A chunk of its own
 * (examples.tsx loads it with the first example), as the list of 600 files is too large for the first load of every page.
 */
export const FILES = import.meta.glob<{ default: ComponentType }>("./*/*/*.tsx");
