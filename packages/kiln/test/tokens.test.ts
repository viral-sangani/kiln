// Every Kiln token that a theme's components, blocks and stylesheets read, or that the shared core reads, must exist in
// that theme's tokens.css, in Light (:root) at least. Includes names built at runtime from a token, such as Badge's
// `var(${token}-wash)`: those are checked against the token names that appear as string literals in the same file.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
const THEMES = readdirSync(join(SRC, "themes")).filter((t) => existsSync(join(SRC, "themes", t, "tokens.css")));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

const block = (css: string, selector: RegExp) => css.match(new RegExp(`${selector.source}\\s*\\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";
const names = (css: string) => new Set([...css.matchAll(/(--kiln-[\w-]+)\s*:/g)].map((m) => m[1]));

it("finds at least one theme", () => {
  expect(THEMES).toContain("porcelain");
});

describe.each(THEMES)("theme %s", (theme) => {
  const tokensCss = readFileSync(join(SRC, "themes", theme, "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const defined = names(block(tokensCss, /:root/));
  const darkDefined = names(block(tokensCss, /\.dark/));
  const sources = [...walk(join(SRC, "themes", theme)), ...walk(join(SRC, "core"))].filter((file) => !file.endsWith("tokens.css"));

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
