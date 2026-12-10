// Build @kiln/ui: one ES module (plus .d.ts) per source file, so consumers' bundlers tree-shake
// per component, then ship the stylesheets as source for the consumer's Tailwind to compile.
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkg = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(pkg, "dist");

rmSync(dist, { recursive: true, force: true });
execFileSync(join(pkg, "node_modules/.bin/tsc"), ["-p", join(pkg, "tsconfig.build.json")], { stdio: "inherit" });
cpSync(join(pkg, "src/styles"), join(dist, "styles"), { recursive: true });

// Every module whose source says "use client" must keep it as its first statement, so React Server Components
// treat it as a client boundary. Leading comments (the attribution headers) may sit above it.
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const directiveFirst = (src) => src.replace(/^(\s*(\/\*[\s\S]*?\*\/|\/\/[^\n]*))*\s*/, "").startsWith('"use client";');
const clientSources = walk(join(pkg, "src")).filter((f) => /\.tsx?$/.test(f) && directiveFirst(readFileSync(f, "utf8")));
const missing = clientSources
  .map((f) => f.replace(join(pkg, "src"), dist).replace(/\.tsx?$/, ".js"))
  .filter((f) => !directiveFirst(readFileSync(f, "utf8")));
if (missing.length) {
  console.error(`"use client" missing in:\n${missing.join("\n")}`);
  process.exit(1);
}
const count = (dir) => clientSources.filter((f) => f.includes(`/src/${dir}/`)).length;
console.log(`Built ${count("components")} components and ${count("blocks")} block modules into dist/, each keeping "use client".`);
