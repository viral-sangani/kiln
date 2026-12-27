import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import type { Demo } from "./types";

/*
 * The demos' code. Each demo's live example is the default export of demos/<theme>/<category>/<slug>.tsx, a file that
 * stands on its own: the catalog prints it as the usage example, so what the site shows is what people copy. A file
 * loads the first time something shows it. A theme without its own file for a demo wears Porcelain's.
 */
const FILES = import.meta.glob<{ default: ComponentType }>("./*/*/*.tsx");

const BASE = "porcelain";

function fileOf(theme: string, demo: Demo) {
  const own = `./${theme}/${demo.category}/${demo.slug}.tsx`;
  const file = own in FILES ? own : `./${BASE}/${demo.category}/${demo.slug}.tsx`;
  if (!(file in FILES)) throw new Error(`No example for ${demo.category}/${demo.slug}: add src/demos/${BASE}/${demo.category}/${demo.slug}.tsx`);
  return file;
}

/** The examples whose code has arrived. */
const loaded = new Map<string, ComponentType>();
/** The component each file renders as. Set once per file, so an example keeps its state when its page renders again. */
const components = new Map<string, ComponentType>();

/** Loads a demo's example. Await it before the first render to show the example at once, without a fallback. */
export async function loadExample(theme: string, demo: Demo): Promise<ComponentType> {
  const file = fileOf(theme, demo);
  const example = loaded.get(file) ?? (await FILES[file]!()).default;
  loaded.set(file, example);
  return example;
}

function componentOf(theme: string, demo: Demo): ComponentType {
  const file = fileOf(theme, demo);
  let component = components.get(file);
  if (!component) {
    component = loaded.get(file) ?? lazy(async () => ({ default: await loadExample(theme, demo) }));
    components.set(file, component);
  }
  return component;
}

/** A demo's live example. Shows `fallback` until its code has loaded. */
export function Example({ theme, demo, fallback = null }: { theme: string; demo: Demo; fallback?: ReactNode }) {
  const Component = componentOf(theme, demo);
  return (
    <Suspense fallback={fallback}>
      <Component />
    </Suspense>
  );
}
