// Every Kiln token that a theme's components, blocks and stylesheets read, or that the shared core reads, must exist in
// that theme's tokens.css, in Light (:root) at least. Includes names built at runtime from a token, such as Badge's
// `var(${token}-wash)`: those are checked against the token names that appear as string literals in the same file.
// A theme that re-exports another theme's modules, or imports its stylesheets, is checked against those files too.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
const THEMES = readdirSync(join(SRC, "themes")).filter((t) => existsSync(join(SRC, "themes", t, "theme.json")));
const exportsMap = JSON.parse(readFileSync(join(SRC, "../package.json"), "utf8")).exports;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

const block = (css: string, selector: RegExp) => css.match(new RegExp(`${selector.source}\\s*\\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";
const names = (css: string) => new Set([...css.matchAll(/(--kiln-[\w-]+)\s*:/g)].map((m) => m[1]));
const uncommented = (file: string) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** A theme's files, plus every file of another theme that they re-export or import. */
function themeSources(theme: string): string[] {
  const found = new Set(walk(join(SRC, "themes", theme)));
  for (const file of found) {
    for (const [, spec] of uncommented(file).matchAll(/(?:^export \* from|^@import)\s+["'](\.[^"']+)["']/gm)) {
      const path = resolve(dirname(file), spec.replace(/\.js$/, ""));
      if (!relative(join(SRC, "themes"), path).startsWith("..")) {
        const target = [path, `${path}.tsx`, `${path}.ts`].find((f) => existsSync(f) && statSync(f).isFile());
        if (target) found.add(target); // a Set visits what is added while it is being iterated
      }
    }
  }
  return [...found];
}

it("finds at least one theme", () => {
  expect(THEMES).toContain("porcelain");
});

describe.each(THEMES)("theme %s", (theme) => {
  const dir = join(SRC, "themes", theme);
  const meta = JSON.parse(readFileSync(join(dir, "theme.json"), "utf8"));
  const files = themeSources(theme);
  // Its own tokens.css and any it imports from another theme.
  const tokenFiles = files.filter((file) => file.endsWith("tokens.css"));
  const defined = new Set(tokenFiles.flatMap((file) => [...names(block(uncommented(file), /:root/))]));
  const darkDefined = new Set(tokenFiles.flatMap((file) => [...names(block(uncommented(file), /\.dark/))]));
  const sources = [...files, ...walk(join(SRC, "core"))].filter((file) => !file.endsWith("tokens.css"));

  it("defines every token in Light", () => {
    expect(defined.size).toBeGreaterThan(60);
  });

  it("only overrides tokens in Dark that Light defines", () => {
    expect([...darkDefined].filter((name) => !defined.has(name))).toEqual([]);
  });

  it("ships its own CSS and descriptor with the documented dial defaults", () => {
    expect(meta.id).toBe(theme);
    for (const file of ["styles.css", "theme.json"]) {
      expect(exportsMap[`./${theme}/${file}`]).toBe(`./dist/themes/${theme}/${file}`);
    }
    const css = uncommented(join(dir, "tokens.css"));
    const root = block(css, /:root/);
    for (const dial of meta.dials) expect(root).toContain(`${dial.token}: ${dial.default};`);
    for (const [, name] of css.matchAll(/var\((--kiln-[\w-]+)/g)) expect(defined.has(name), name).toBe(true);
  });

  if (meta.extends) {
    // Checking the base vocabulary once covers every module and computed token name tested under the base.
    it("provides the base theme's full token vocabulary in both modes", () => {
      const base = uncommented(join(SRC, "themes", meta.extends, "tokens.css"));
      expect([...names(block(base, /:root/))].filter((key) => !defined.has(key))).toEqual([]);
      expect([...names(block(base, /\.dark/))].filter((key) => !darkDefined.has(key))).toEqual([]);
    });

    it("shares the base modules and their types, with the matching Tailwind config", () => {
      for (const suffix of ["", "/blocks", "/components/*"]) {
        const base = exportsMap[`./${meta.extends}${suffix}`];
        expect(base).toBeDefined();
        expect(exportsMap[`./${theme}${suffix}`]).toEqual(base);
      }
      const styles = uncommented(join(dir, "styles.css"));
      expect(styles).toContain('@import "./tokens.css";');
      expect(styles).toContain(`@config "../${meta.extends}/sources.mjs";`);
    });
  }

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
