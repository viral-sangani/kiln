import type { Demo } from "./types";

/**
 * Every demo's search words, by theme, category and slug, from the `keywords` in the lists. vite.config.ts takes them
 * out of the lists themselves (kiln-search-words), so only what searches carries them: import this from code that loads
 * on demand.
 */
const lists = import.meta.glob<Record<string, string[]>>("./*/*/index.ts", { query: "?words", import: "default", eager: true });

/** A demo's search words. A theme that wears another's demos has the same words for them. */
export function wordsOf(demo: Pick<Demo, "category" | "slug">, theme = "porcelain"): string[] {
  return lists[`./${theme}/${demo.category}/index.ts`]?.[demo.slug] ?? lists[`./porcelain/${demo.category}/index.ts`]?.[demo.slug] ?? [];
}
