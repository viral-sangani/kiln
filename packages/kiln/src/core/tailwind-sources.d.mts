// Types for tailwind-sources.mjs, which ships as plain JavaScript because Tailwind loads it with @config.
export interface ContentEntry {
  base: string;
  pattern: string;
}
export function themeSources(configUrl: string, everything: string[]): { content: ContentEntry[] };
export function usedFiles(options: { root: string; pkgRoot: string; cwd: string; within: string[] }):
  | { files: string[]; unused: string[]; imports: number; scanned: number }
  | { files: null; reason: string };
export function resolveSubpath(exportsField: Record<string, unknown> | undefined, subpath: string): string | null | undefined;
export function importsOf(text: string, name: string): { subpath: string; names: string[] | "*" }[];
