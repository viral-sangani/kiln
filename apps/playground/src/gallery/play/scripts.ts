import type { Script } from "./index";

/** Every demo's script, by file. A chunk of its own, loaded with the first preview that comes into view. */
const SCRIPTS = import.meta.glob<{ default: Script }>("./*/*.ts");

/** Loads a demo's script, or null for a demo that shows itself. */
export async function loadScript(category: string, slug: string): Promise<Script | null> {
  const load = SCRIPTS[`./${category}/${slug}.ts`];
  return load ? (await load()).default : null;
}
