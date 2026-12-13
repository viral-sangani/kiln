// Build @kiln/ui: one ES module (plus .d.ts) per source file, so consumers' bundlers tree-shake
// per component, then ship the stylesheets as source, at the same paths, for the consumer's Tailwind to compile.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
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
// Stylesheets and theme descriptors ship as they are, next to the compiled modules.
for (const file of walk(join(pkg, "src")).filter((f) => f.endsWith(".css") || f.endsWith("/theme.json"))) cpSync(file, file.replace(join(pkg, "src"), dist));
const directiveFirst = (src) => src.replace(/^(\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*))*\s*/, "").startsWith('"use client";');
const clientSources = walk(join(pkg, "src")).filter((f) => /\.tsx?$/.test(f) && directiveFirst(readFileSync(f, "utf8")));
const missing = clientSources
  .map((f) => f.replace(join(pkg, "src"), dist).replace(/\.tsx?$/, ".js"))
  .filter((f) => !directiveFirst(readFileSync(f, "utf8")));
if (missing.length) {
  console.error(`"use client" missing in:\n${missing.join("\n")}`);
  process.exit(1);
}
const themes = readdirSync(join(pkg, "src/themes")).filter((t) => existsSync(join(pkg, "src/themes", t, "index.ts")));
// Count modules, not client modules: a theme that re-exports another's implementations has no directives of its own.
const modules = walk(join(pkg, "src/themes")).filter((f) => /\.tsx?$/.test(f) && !f.endsWith("/index.ts"));
const count = (theme, dir) => modules.filter((f) => f.includes(`/src/themes/${theme}/${dir}/`)).length;
const summary = themes.map((t) => `${t}: ${count(t, "components")} components, ${count(t, "blocks")} block modules`).join("; ");
// Each theme's styles.css, and every stylesheet it imports by relative path, must ship.
const broken = themes.flatMap((t) => {
  const entry = join(dist, "themes", t, "styles.css");
  if (!existsSync(entry)) return [`${t}: styles.css`];
  return [...readFileSync(entry, "utf8").matchAll(/@import\s+"(\.[^"]+)"/g)]
    .map((m) => m[1])
    .filter((spec) => !existsSync(join(dirname(entry), spec)))
    .map((spec) => `${t}: styles.css imports ${spec}`);
});
if (broken.length) {
  console.error(`Missing stylesheets in dist:\n${broken.join("\n")}`);
  process.exit(1);
}
console.log(`Built ${themes.length} theme${themes.length === 1 ? "" : "s"} into dist/ (${summary}), every client module keeping "use client".`);
