// Every Kiln token a component or block reads must exist in tokens.css, in Light (:root) at least.
// Includes names built at runtime from a token, such as Badge's `var(${token}-wash)`: those are checked against
// the token names that appear as string literals in the same file.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
const tokensCss = readFileSync(join(SRC, "styles/tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rootBlock = tokensCss.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
const defined = new Set([...rootBlock.matchAll(/(--kiln-[\w-]+)\s*:/g)].map((m) => m[1]));
const darkBlock = tokensCss.match(/\.dark\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
const darkDefined = new Set([...darkBlock.matchAll(/(--kiln-[\w-]+)\s*:/g)].map((m) => m[1]));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

const sources = walk(SRC).filter((file) => !file.endsWith("tokens.css"));

describe("design tokens", () => {
  it("defines every token in Light", () => {
    expect(defined.size).toBeGreaterThan(60);
  });

  it("only overrides tokens in Dark that Light defines", () => {
    expect([...darkDefined].filter((name) => !defined.has(name))).toEqual([]);
  });

  it.each(sources.map((file) => [relative(SRC, file), file]))("%s reads only defined tokens", (_, file) => {
    const code = readFileSync(file, "utf8");
    const used = [...code.matchAll(/(--kiln-[a-z0-9-]*[a-z0-9])(?![\w-])/g)].map((m) => m[1]);
    // `var(${token}-wash)` style names: each base name written as a literal "--kiln-x" in this file, plus the suffix.
    const bases = [...code.matchAll(/["'](--kiln-[\w-]+)["']/g)].map((m) => m[1]);
    const suffixes = [...code.matchAll(/var\(\$\{\w+\}(-[\w-]+)\)/g)].map((m) => m[1]);
    const built = suffixes.flatMap((suffix) => bases.map((base) => `${base}${suffix}`));
    const missing = [...new Set([...used, ...built])].filter((name) => !defined.has(name));
    expect(missing).toEqual([]);
  });
});
