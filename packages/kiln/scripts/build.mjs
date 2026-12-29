// Build @kilnui/react: one ES module (plus .d.ts) per source file, so consumers' bundlers tree-shake
// per component, then ship the stylesheets as source, at the same paths, for the consumer's Tailwind to compile.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const pkg = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(pkg, "dist");

// Liquid Glass re-exports one module per Porcelain module: refresh those generated shims first, so a component or
// block added to Porcelain reaches Glass in the same build (commit the files it writes, like the catalog).
execFileSync(process.execPath, [join(pkg, "scripts/glass-modules.mjs")], { stdio: "inherit" });

rmSync(dist, { recursive: true, force: true });
execFileSync(join(pkg, "node_modules/.bin/tsc"), ["-p", join(pkg, "tsconfig.build.json")], { stdio: "inherit" });

// Every module whose source says "use client" must keep it as its first statement, so React Server Components
// treat it as a client boundary. Leading comments (the attribution headers) may sit above it.
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
// Stylesheets, theme descriptors and the Tailwind source configs ship as they are, next to the compiled modules.
for (const file of walk(join(pkg, "src")).filter((f) => /\.(css|mjs)$/.test(f) || f.endsWith("/theme.json"))) cpSync(file, file.replace(join(pkg, "src"), dist));

// The module graph that core/tailwind-sources.mjs follows to give Tailwind only the files a project uses: for each
// compiled module, what it imports (relative modules only), the names it declares and what it re-exports.
const rel = (file) => relative(dist, file).split(sep).join("/");
const graph = {};
for (const file of walk(dist).filter((f) => f.endsWith(".js"))) {
  const js = readFileSync(file, "utf8");
  const dts = existsSync(file.replace(/\.js$/, ".d.ts")) ? readFileSync(file.replace(/\.js$/, ".d.ts"), "utf8") : "";
  const local = (spec) => rel(join(dirname(file), spec));
  // Every quoted relative module path counts as an import, whatever the statement: more files is safe, fewer is not.
  const imports = [...js.matchAll(/["'](\.{1,2}\/[^"'\n]+\.js)["']/g)].map((m) => local(m[1]));
  const names = new Set();
  const reexports = [];
  const clause = (text) =>
    text
      .split(",")
      .map((part) => part.trim().replace(/^type\s+/, ""))
      .filter(Boolean)
      .map((part) => {
        const [inner, outer = inner] = part.split(/\s+as\s+/).map((s) => s.trim());
        return [outer, inner];
      });
  for (const source of [js, dts]) {
    for (const m of source.matchAll(/^export\s+(?:declare\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|const|let|var|class|enum|interface|type|namespace)\s+([\w$]+)/gm)) names.add(m[1]);
    if (/^export\s+default\b/m.test(source)) names.add("default");
    for (const m of source.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}\s*(?:from\s*["']([^"']+)["'])?/gm)) {
      if (!m[2]) clause(m[1]).forEach(([outer]) => names.add(outer));
      else if (m[2].startsWith(".")) reexports.push({ from: local(m[2]), names: clause(m[1]) });
    }
    for (const m of source.matchAll(/^export\s+\*\s+from\s*["'](\.{1,2}\/[^"']+)["']/gm)) reexports.push({ from: local(m[1]), names: null });
  }
  const unique = [...new Map(reexports.map((r) => [JSON.stringify(r), r])).values()];
  graph[rel(file)] = { imports: [...new Set(imports)].sort(), names: [...names].sort(), reexports: unique };
}
const unknown = Object.entries(graph).flatMap(([m, node]) => node.imports.filter((i) => !graph[i]).map((i) => `${m} -> ${i}`));
if (unknown.length) {
  console.error(`sources.json: imports of modules that were not built:\n${unknown.join("\n")}`);
  process.exit(1);
}
writeFileSync(join(dist, "sources.json"), `${JSON.stringify({ version: 1, modules: graph })}\n`);
const directiveFirst = (src) => src.replace(/^(\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*))*\s*/, "").startsWith('"use client";');
const clientSources = walk(join(pkg, "src")).filter((f) => /\.tsx?$/.test(f) && directiveFirst(readFileSync(f, "utf8")));
const missing = clientSources
  .map((f) => f.replace(join(pkg, "src"), dist).replace(/\.tsx?$/, ".js"))
  .filter((f) => !directiveFirst(readFileSync(f, "utf8")));
if (missing.length) {
  console.error(`"use client" missing in:\n${missing.join("\n")}`);
  process.exit(1);
}
// A theme can map its package exports straight to another theme's modules and have no index.ts of its own.
const themes = readdirSync(join(pkg, "src/themes")).filter((t) => existsSync(join(pkg, "src/themes", t, "theme.json")));
const modules = walk(join(pkg, "src/themes")).filter((f) => /\.tsx?$/.test(f) && !f.endsWith("/index.ts"));
const count = (theme, dir) => modules.filter((f) => f.includes(`/src/themes/${theme}/${dir}/`)).length;
const summary = themes.map((t) => {
  const base = JSON.parse(readFileSync(join(dist, "themes", t, "theme.json"), "utf8")).extends;
  return base ? `${t}: shares ${base}` : `${t}: ${count(t, "components")} components, ${count(t, "blocks")} block modules`;
}).join("; ");
// Each theme's styles.css, every stylesheet it imports and its Tailwind config must ship.
const broken = themes.flatMap((t) => {
  const entry = join(dist, "themes", t, "styles.css");
  if (!existsSync(entry)) return [`${t}: styles.css`];
  return [...readFileSync(entry, "utf8").matchAll(/@(?:import|config)\s+"(\.[^"]+)"/g)]
    .map((m) => m[1])
    .filter((spec) => !existsSync(join(dirname(entry), spec)))
    .map((spec) => `${t}: styles.css imports ${spec}`);
});
if (broken.length) {
  console.error(`Missing stylesheets in dist:\n${broken.join("\n")}`);
  process.exit(1);
}
console.log(`Built ${themes.length} theme${themes.length === 1 ? "" : "s"} into dist/ (${summary}), every client module keeping "use client".`);
