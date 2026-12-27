import { lazy, type ComponentType } from "react";
import type { Demo } from "./types";

/*
 * The demos' code. Each demo's live example is the default export of demos/<theme>/<category>/<slug>.tsx, a file that
 * stands on its own: the catalog prints it as the usage example, so what the site shows is what people copy. A file
 * loads the first time something shows it. A theme without its own file for a demo wears Porcelain's. The list of
 * files is itself a chunk (example-files.ts), loaded with the first example.
 */

type Files = Record<string, () => Promise<{ default: ComponentType }>>;
let files: Promise<Files> | undefined;
const allFiles = () => (files ??= import("./example-files").then((m) => m.FILES));

const BASE = "porcelain";

const keyOf = (theme: string, demo: Demo) => `${theme}/${demo.category}/${demo.slug}`;

function fileOf(all: Files, theme: string, demo: Demo) {
  const own = `./${theme}/${demo.category}/${demo.slug}.tsx`;
  const file = own in all ? own : `./${BASE}/${demo.category}/${demo.slug}.tsx`;
  if (!(file in all)) throw new Error(`No example for ${demo.category}/${demo.slug}: add src/demos/${BASE}/${demo.category}/${demo.slug}.tsx`);
  return file;
}

/** The examples whose code has arrived, by theme, category and slug. */
const loaded = new Map<string, ComponentType>();
/** The component each example renders as. Set once per example, so it keeps its state when its page renders again. */
const components = new Map<string, ComponentType>();

/** Loads a demo's example. Await it before the first render to show the example at once, without a fallback. */
export async function loadExample(theme: string, demo: Demo): Promise<ComponentType> {
  const key = keyOf(theme, demo);
  const known = loaded.get(key);
  if (known) return known;
  const all = await allFiles();
  const example = (await all[fileOf(all, theme, demo)]!()).default;
  loaded.set(key, example);
  return example;
}

/** Whether a demo's example has arrived, so it can render at once. */
export const isExampleLoaded = (theme: string, demo: Demo) => loaded.has(keyOf(theme, demo));

function componentOf(theme: string, demo: Demo): ComponentType {
  const key = keyOf(theme, demo);
  let component = components.get(key);
  if (!component) {
    component = loaded.get(key) ?? lazy(async () => ({ default: await loadExample(theme, demo) }));
    components.set(key, component);
  }
  return component;
}

/**
 * A demo's live example. It suspends until its code has loaded, so render it inside a <Suspense>: one boundary around
 * the whole preview, as a boundary in here would still hold the page's ready-made HTML when the preview around it
 * starts, and React would throw that HTML away.
 */
export function Example({ theme, demo }: { theme: string; demo: Demo }) {
  const Component = componentOf(theme, demo);
  return <Component />;
}
