/*
 * Kiln · which of a theme's files Tailwind scans for class names.
 *
 * Each theme's styles.css loads a two-line config (`@config "./sources.mjs"`) that calls this. Tailwind then
 * generates classes only for the Kiln modules the project uses, instead of for every component in the theme:
 *
 * - In a production build (NODE_ENV=production, which `vite build` and `next build` set), it reads the project's
 *   own code for imports of this package, follows each imported component's own imports through the package's
 *   module graph (dist/sources.json, written by scripts/build.mjs), and hands Tailwind only those files.
 * - Everywhere else (a dev server, the Tailwind CLI without NODE_ENV, tests) it hands Tailwind the whole theme, so a
 *   component imported a second ago is never unstyled.
 * - Whenever it cannot be sure (no graph, a name it does not know, `import *`, a dynamic import, no imports found at
 *   all, any error), it includes more, up to the whole theme. A missing style is worse than a larger stylesheet.
 *
 * KILN_STYLES=all forces the whole theme; KILN_STYLES=used forces the selection, even while developing.
 * KILN_STYLES_DEBUG=1 prints what was chosen.
 *
 * Only files inside the theme folders count: src/core holds no utility classes (see AGENTS.md).
 */

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** Folders under the project that never hold its own source. Dot folders (.next, .git, .turbo ...) are skipped too. */
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "out", "coverage", "storybook-static", "vendor"]);
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx)$/;
const MAX_FILE = 2 * 1024 * 1024;
const MAX_FILES = 50_000;

/**
 * The Tailwind config for one theme's stylesheet.
 * @param {string} configUrl import.meta.url of the theme's sources.mjs
 * @param {string[]} everything the theme's folders to scan in full, relative to the folder that holds `themes/`
 *   (for example ["themes/porcelain"]); only `.js` files when built, `.ts`/`.tsx` when running from the source
 */
export function themeSources(configUrl, everything) {
  const themeDir = dirname(fileURLToPath(configUrl));
  const root = resolve(themeDir, "../.."); // dist/ when installed, src/ in the Kiln repo
  const built = existsSync(join(root, "sources.json"));
  const mode = process.env.KILN_STYLES ?? (process.env.NODE_ENV === "production" ? "used" : "all");
  // Tailwind also scans the project on its own, and a folder named here gets read in full by that scan, source maps
  // and type files included, unless they are ruled out by name. So every list ends with what must not count.
  const skipBuilt = [{ base: root, pattern: "!**/*.{map,ts}" }];
  let content = everything.map((dir) => ({ base: root, pattern: `${dir}/**/*.${built ? "js" : "{ts,tsx}"}` }));
  if (built) content.push(...skipBuilt);
  let why = mode === "all" ? "everything (not a production build; KILN_STYLES=used selects anyway)" : "";
  if (mode !== "all") {
    if (!built) why = "everything (no dist/sources.json: running from the source)";
    else {
      try {
        const picked = usedFiles({ root, pkgRoot: resolve(root, ".."), cwd: process.cwd(), within: everything });
        if (picked.files) {
          content = [
            ...picked.files.map((file) => ({ base: root, pattern: file })),
            ...picked.unused.map((file) => ({ base: root, pattern: `!${file}` })),
            ...skipBuilt,
          ];
          why = `${picked.files.length} files, for ${picked.imports} imports in ${picked.scanned} project files`;
        } else why = `everything (${picked.reason})`;
      } catch (error) {
        why = `everything (${error instanceof Error ? error.message : String(error)})`;
      }
    }
  }
  if (process.env.KILN_STYLES_DEBUG) process.stderr.write(`kiln styles (${everything.join(", ")}): ${why}\n`);
  return { content };
}

/**
 * The theme files a project's imports reach, relative to `root` (dist/), or `{ files: null, reason }` when the answer
 * is "everything".
 */
export function usedFiles({ root, pkgRoot, cwd, within }) {
  const graph = JSON.parse(readFileSync(join(root, "sources.json"), "utf8"));
  const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
  const name = pkg.name;
  const { files: projectFiles, roots } = projectSources(cwd, name, pkgRoot);
  const wanted = new Set(); // module paths (relative to root) whose whole import closure counts
  let imports = 0;
  for (const file of projectFiles) {
    let text;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    if (!text.includes(name)) continue;
    for (const use of importsOf(text, name)) {
      imports++;
      const target = resolveSubpath(pkg.exports, use.subpath);
      if (target === undefined) continue; // not a module of ours (a typo the project's own build will report)
      if (target === null) return { files: null, reason: `cannot place ${name}${use.subpath}` };
      if (!target.endsWith(".js")) continue; // styles.css, theme.json, catalog.json
      const module = relative(root, join(pkgRoot, target)).split(sep).join("/");
      if (!graph.modules[module]) return { files: null, reason: `${module} is not in sources.json` };
      if (use.names === "*") wanted.add(module);
      else
        for (const n of use.names) {
          const found = definers(graph, module, n, new Set());
          if (found) found.forEach((m) => wanted.add(m));
          else wanted.add(module); // a name we cannot trace: everything the entry reaches
        }
    }
  }
  if (!imports) return { files: null, reason: `no imports of ${name} found under ${roots.join(", ")}` };
  const reached = new Set();
  const visit = (m) => {
    if (reached.has(m) || !graph.modules[m]) return;
    reached.add(m);
    for (const dep of graph.modules[m].imports) visit(dep);
  };
  wanted.forEach(visit);
  const inTheme = (m) => within.some((dir) => m.startsWith(`${dir}/`));
  const files = [...reached].filter(inTheme).sort();
  const unused = Object.keys(graph.modules).filter((m) => inTheme(m) && !reached.has(m)).sort();
  return { files, unused, imports, scanned: projectFiles.length };
}

/** The modules that define `name` as seen from `module`, following re-exports; null when it cannot be traced. */
function definers(graph, module, name, seen) {
  if (seen.has(module)) return null;
  seen.add(module);
  const node = graph.modules[module];
  if (!node) return null;
  if (node.names.includes(name)) return [module];
  for (const re of node.reexports) {
    if (re.names) {
      const pair = re.names.find(([exported]) => exported === name);
      if (pair) return definers(graph, re.from, pair[1], seen);
    } else {
      const found = definers(graph, re.from, name, seen);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Where a subpath of the package ("", "/porcelain", "/porcelain/components/actions/button") leads, by its `exports`:
 * the target path, undefined when no export matches, or null when it matches in a way this does not understand.
 */
export function resolveSubpath(exportsField, subpath) {
  const key = `.${subpath}`;
  const target = (value) => {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") return target(value.import ?? value.default ?? value.node ?? null);
    return null;
  };
  if (exportsField?.[key] !== undefined) return target(exportsField[key]);
  for (const [pattern, value] of Object.entries(exportsField ?? {})) {
    const star = pattern.indexOf("*");
    if (star < 0) continue;
    const head = pattern.slice(0, star);
    const tail = pattern.slice(star + 1);
    if (key.startsWith(head) && key.endsWith(tail) && key.length >= head.length + tail.length) {
      const t = target(value);
      return t === null ? null : t.replace("*", key.slice(head.length, key.length - tail.length));
    }
  }
  return undefined;
}

/**
 * What one file imports from the package: `{ subpath, names }` per statement, where names is a list or "*" (all of it:
 * a namespace or default import, a dynamic import, require, or the package named in any other way).
 */
export function importsOf(text, name) {
  const pkg = name.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const spec = `(?<q>["'\`])${pkg}(?<sub>(?:/[\\w.@-]+)*)\\k<q>`;
  const found = [];
  const covered = [];
  const take = (re, handle) => {
    for (const m of text.matchAll(re)) {
      covered.push([m.index, m.index + m[0].length]);
      const use = handle(m);
      if (use) found.push(use);
    }
  };
  // import X, { A, B as C, type D } from "pkg/sub";   import type { T } from "pkg/sub";   import * as K from ...
  take(new RegExp(`\\bimport\\s+(type\\s+)?([\\w$\\s{},*]*?)\\s*from\\s*${spec}`, "g"), (m) => {
    if (m[1]) return null;
    return { subpath: m.groups.sub, names: clauseNames(m[2]) };
  });
  // export { A } from "pkg/sub";   export * from "pkg/sub";   export type { T } from ...
  take(new RegExp(`\\bexport\\s+(type\\s+)?(\\*(?:\\s+as\\s+[\\w$]+)?|\\{[^}]*\\})\\s*from\\s*${spec}`, "g"), (m) => {
    if (m[1]) return null;
    return { subpath: m.groups.sub, names: m[2].startsWith("*") ? "*" : clauseNames(m[2]) };
  });
  // Anything else that names the package: import "pkg/sub", import("pkg/sub"), require("pkg/sub"), vi.mock(...).
  for (const m of text.matchAll(new RegExp(spec, "g"))) {
    if (covered.some(([from, to]) => m.index >= from && m.index < to)) continue;
    found.push({ subpath: m.groups.sub, names: "*" });
  }
  return found;
}

/** The imported names of an import clause, or "*" when the whole module counts. */
function clauseNames(clause) {
  const text = clause.trim();
  if (!text || text.includes("*")) return "*";
  const brace = text.indexOf("{");
  if (brace < 0 || text.slice(0, brace).replace(",", "").trim()) return "*"; // a default import
  const names = [];
  for (const part of text.slice(brace + 1, text.lastIndexOf("}")).split(",")) {
    const item = part.trim();
    if (!item || /^type\s/.test(item)) continue;
    const imported = item.split(/\s+as\s+/)[0].trim();
    if (imported === "default") return "*";
    names.push(imported);
  }
  return names;
}

/**
 * The project's own source files: everything under its workspace root (or its own root when it is not in a
 * workspace), and under each dependency that itself depends on this package (a shared UI package, say).
 */
function projectSources(cwd, name, pkgRoot) {
  const project = up(cwd, (d) => existsSync(join(d, "package.json"))) ?? cwd;
  const workspace = up(dirname(project), isWorkspaceRoot);
  const roots = [workspace ?? project];
  const self = safeReal(pkgRoot);
  // Dependencies that depend on Kiln, found through node_modules from the project up.
  const queue = [project];
  const seen = new Set([safeReal(project)]);
  while (queue.length) {
    const dir = queue.shift();
    const manifest = readPackage(dir);
    if (!manifest) continue;
    const deps = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies, ...manifest.peerDependencies, ...manifest.optionalDependencies });
    for (const dep of deps) {
      if (dep === name) continue;
      const at = up(dir, (d) => existsSync(join(d, "node_modules", dep, "package.json")));
      if (!at) continue;
      const real = safeReal(join(at, "node_modules", dep));
      if (seen.has(real) || real === self) continue;
      seen.add(real);
      const theirs = readPackage(real);
      const declares = theirs && [theirs.dependencies, theirs.peerDependencies, theirs.devDependencies].some((d) => d && name in d);
      if (!declares) continue;
      if (!roots.some((r) => (real + sep).startsWith(r + sep))) roots.push(real);
      queue.push(real);
    }
  }
  const files = [];
  const visit = (dir) => {
    if (files.length >= MAX_FILES) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) visit(path);
      } else if (entry.isFile() && SOURCE_FILE.test(entry.name) && !entry.name.endsWith(".d.ts")) {
        try {
          if (statSync(path).size <= MAX_FILE) files.push(path);
        } catch {
          /* gone since the listing */
        }
      }
    }
  };
  roots.forEach(visit);
  return { files, roots };
}

function isWorkspaceRoot(dir) {
  if (["pnpm-workspace.yaml", "lerna.json", "rush.json"].some((f) => existsSync(join(dir, f)))) return true;
  return Boolean(readPackage(dir)?.workspaces);
}

function readPackage(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  } catch {
    return null;
  }
}

function safeReal(path) {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

function up(from, test) {
  let dir = resolve(from);
  for (;;) {
    if (test(dir)) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
