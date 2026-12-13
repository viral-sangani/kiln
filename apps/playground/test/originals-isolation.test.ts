// The originals bring their own styles and scripts, which must not reach Kiln's. UI Stacks and Arc render in the page,
// so their stylesheets are compiled here and every rule checked to stay with the originals. Panelo runs in a sandboxed
// frame.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { build, preprocessCSS, resolveConfig } from "vite";
import { describe, expect, it } from "vitest";

const path = (file: string) => join(import.meta.dirname, "../src/originals", file);

/** The stylesheet as the playground's build compiles it. */
async function compile(file: string) {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [tailwindcss()],
    build: { write: false, minify: false, cssMinify: false, rollupOptions: { input: path(file) } },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => ("output" in r ? r.output : []));
  return outputs.flatMap((o) => (o.type === "asset" && o.fileName.endsWith(".css") ? [String(o.source)] : [])).join("\n");
}

/** The selectors of every style rule that isn't nested in another, looking through @media, @layer and the like. */
function outerSelectors(css: string) {
  const selectors: string[] = [];
  const open: ("group" | "rule")[] = [];
  let prelude = "";
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
    if (char === "{") {
      const text = prelude.trim();
      const group = /^@(media|supports|layer|container|starting-style)\b/.test(text);
      // Keyframe steps and @property bodies are not selectors.
      if (!group && !text.startsWith("@") && !open.includes("rule")) selectors.push(text);
      open.push(group ? "group" : "rule");
      prelude = "";
    } else if (char === "}") {
      open.pop();
      prelude = "";
    } else if (char === ";") prelude = "";
    else prelude += char;
  }
  return selectors;
}

/** The selectors of a comma-separated list, leaving the commas inside brackets and escapes alone. */
const list = (selector: string) => selector.split(/(?<!\\),\s+(?=[.:])/);

/** Whether only elements in the wrapper can match: under it, or a group or peer variant whose subject is under it. */
const scoped = (selector: string) =>
  selector.startsWith(".uistacks-original") || selector.startsWith(":where(.uistacks-original ") || /^:is\(:where\(\.(group|peer)[^ ]* (~ )?:is\(\.uistacks-original /.test(selector);

describe("the UI Stacks stylesheet", () => {
  it("styles nothing outside the originals' wrapper", async () => {
    const css = await compile("uistacks/uistacks.css");
    const selectors = outerSelectors(css);
    expect(selectors.length).toBeGreaterThan(0);
    // Tailwind's own `@layer properties` sets its variables' defaults on everything; it styles nothing.
    const outside = selectors.filter((s) => !/^\*, ::?before, ::?after, ::backdrop$/.test(s) && !list(s).every(scoped));
    expect(outside).toEqual([]);
  }, 60_000);
});

/** Splits a selector list at its top-level commas. */
function alternatives(selector: string) {
  const parts = [""];
  let depth = 0;
  for (const char of selector) {
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    if (char === "," && depth === 0) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim());
}

/**
 * Whether a selector can match an element that is not Arc's: it names neither the scope nor a CSS module's class
 * (`arcm_` below). A name inside :has() or :not() does not count, as the element matched is not the one named.
 */
function reachesOutside(selector: string) {
  let rest = selector;
  let before;
  do {
    before = rest;
    rest = rest.replace(/:(has|not)\((?:[^()]|\([^()]*\))*\)/g, "");
  } while (rest !== before);
  return !/\.(arc-|arcm_)/.test(rest);
}

describe("the Arc stylesheets", () => {
  it("are told apart from rules that would reach the page", () => {
    const outside = ["body", ":root", "html .x", ':root:has(.arcm_sheet) body', 'div:not(.arc-scope)', '[data-arc-theme="dark"] button'];
    expect(outside.filter(reachesOutside)).toEqual(outside);
    expect([".arc-scope h1", '[data-arc-theme="dark"] .arcm_bar', ".arcm_kpi figcaption > :first-child"].filter(reachesOutside)).toEqual([]);
  });

  // Every stylesheet in the folder, so one a preview starts to import later is covered too.
  it("style nothing outside Arc's scope and its own modules, and name no keyframes or fonts Kiln could pick up", async () => {
    const files = globSync("arc/**/*.css", { cwd: path(".") });
    expect(files).toContain("arc/foundation.css");
    expect(files.filter((file) => file.endsWith(".module.css")).length).toBeGreaterThan(100);
    const config = await resolveConfig({ configFile: false, logLevel: "silent", css: { modules: { generateScopedName: "arcm_[local]" } } }, "build");

    const outside: string[] = [];
    for (const file of files) {
      const { code } = await preprocessCSS(readFileSync(path(file), "utf8"), path(file), config);
      for (const selector of outerSelectors(code).flatMap(alternatives)) if (reachesOutside(selector)) outside.push(`${file}: ${selector}`);
      for (const [, name] of code.matchAll(/@keyframes\s+([^\s{]+)/g)) if (!/^arc(-|m_)/.test(name!)) outside.push(`${file}: @keyframes ${name}`);
      for (const [rule] of code.matchAll(/@font-face|@import[^;]*|url\(\s*["']?(?:https?:)?\/\/[^)]*\)/g)) outside.push(`${file}: ${rule}`);
    }
    expect(outside).toEqual([]);
  }, 60_000);
});

describe("the Panelo frame", () => {
  const source = readFileSync(path("panelo.tsx"), "utf8");

  it("is sandboxed with an opaque origin and no network", () => {
    const sandbox = /sandbox="([^"]*)"/.exec(source)?.[1].split(" ");
    expect(sandbox).toContain("allow-scripts");
    expect(sandbox).not.toContain("allow-same-origin");
    expect(sandbox).not.toContain("allow-top-navigation");
    expect(source).toContain("default-src 'none'");
  });
});
