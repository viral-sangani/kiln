import postcss from "postcss";

/*
 * Scopes a theme's stylesheet to part of a page. The playground's shell is always Porcelain: neutral, so the chrome
 * never competes with what it shows. A theme like Liquid Glass then applies only inside a preview stage
 * ([data-kiln-stage="<theme>"]) and the layers a preview opens inside its LayerContainer.
 *
 * vite.config.ts runs this on the theme's own files (the ones its styles.css imports with "./": tokens.css,
 * material.css ...) when the playground imports `virtual:kiln-stage/<theme>.css`. The rewrite is small because those
 * files are: token blocks on :root and .dark, and rules hung off Kiln's utility classes.
 *
 *   :root { --kiln-page: ... }      ->  :is(<scope>) { ... }                   (the theme's token values)
 *   .dark { ... }                   ->  .dark :is(<scope>), :is(<scope>).dark, :is(<scope>) .dark { ... }
 *   .bg-float { ... }               ->  :where(<scope>) .bg-float, .bg-float:where(<scope>) { ... }
 *
 * :where() adds no specificity and at-rules (@layer, @media) are kept, so every rule keeps its place in the cascade:
 * material.css's layered rules still lose to a utility, its unlayered ones still win.
 */

/** Comma-separated selector list, split only at the top level (not inside :is(...) or [attr="a,b"]). */
function splitList(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (quote) {
      if (c === quote && list[i - 1] !== "\\") quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && depth === 0) {
      parts.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(list.slice(start).trim());
  return parts.filter(Boolean);
}

/** The scoped form of one selector list. `scope` is a selector list too, e.g. `[data-kiln-stage="glass"], [...]`. */
export function scopeSelectors(list: string, scope: string, dark = ".dark"): string {
  const s = `:is(${scope})`;
  return splitList(list)
    .flatMap((sel) => {
      if (sel === ":root" || sel === "html") return [s];
      // A preview can include its own dark surface, such as a payment card in a light phone screen.
      if (sel === dark) return [`${dark} ${s}`, `${s}${dark}`, `${s} ${dark}`];
      if (sel.includes(":root")) return [sel.replaceAll(":root", s)];
      const inside = `:where(${scope}) ${sel}`;
      // The scope element itself can carry the class too (the stage is a bg-backdrop). Not after a pseudo-element.
      return sel.includes("::") ? [inside] : [inside, `${sel}:where(${scope})`];
    })
    .join(",\n");
}

/** Rewrites every style rule in `css` to apply only under `scope` (see the top of this file). */
export function scopeCss(css: string, scope: string, dark = ".dark"): string {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let i = 0;

  // The text up to the brace that closes the current block, with the braces inside it balanced.
  const raw = (): string => {
    let depth = 1;
    const from = i;
    while (i < src.length && depth > 0) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}") depth--;
      i++;
    }
    return src.slice(from, i - 1);
  };

  const block = (): string => {
    let out = "";
    while (i < src.length) {
      const open = src.indexOf("{", i);
      const close = src.indexOf("}", i);
      const semi = src.indexOf(";", i);
      const first = Math.min(...[open, close, semi].map((n) => (n < 0 ? Infinity : n)));
      if (first === Infinity) {
        out += src.slice(i);
        i = src.length;
        break;
      }
      if (first === close) {
        out += src.slice(i, close);
        i = close + 1;
        return out;
      }
      if (first === semi) {
        // A statement at this level: `@layer a, b;`, `@import ...;`.
        out += src.slice(i, semi + 1);
        i = semi + 1;
        continue;
      }
      const prelude = src.slice(i, open).trim();
      i = open + 1;
      if (/^@(keyframes|-webkit-keyframes|font-face|property|counter-style)\b/.test(prelude)) out += `${prelude} {${raw()}}\n`;
      else if (prelude.startsWith("@")) out += `${prelude} {\n${block()}}\n`;
      else out += `${scopeSelectors(prelude, scope, dark)} {${raw()}}\n`;
    }
    return out;
  };

  return block().replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** The relative files a theme's styles.css imports ("./tokens.css", "./material.css"), in order. Core is left out:
 * the shell's Porcelain stylesheet already brings it, and its rules are the same in every theme. */
export function ownImports(stylesCss: string): string[] {
  return [...stylesCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/@import\s+(?:url\()?["'](\.\/[^"']+)["']/g)].map((m) => m[1]);
}

/** The selector that a theme's stage CSS is scoped to: its preview stages and the layers they open. */
export const stageScope = (theme: string) => `[data-kiln-stage="${theme}"], [data-kiln-stage-layer="${theme}"]`;

/** The homepage's inert ThemeSample uses only a card, a checked switch and a rounded primary button. Keep those
 * tokens, including anything their Light and Dark values reference, in one small stylesheet for all the samples. */
export function sampleTokens(css: string) {
  const sheet = postcss.parse(css);
  const used = new Set([
    "backdrop", "panel", "ink", "shade", "signal", "on-contrast", "button-primary-fill",
    "radius-panel", "radius-nested", "radius-control-xs", "shadow-resting", "shadow-button-primary", "text-label", "text-caption",
  ]);
  // A Set's iterator visits newly added names too, once each, including references through other tokens.
  for (const name of used) {
    sheet.walkDecls(`--kiln-${name}`, ({ value }) => {
      for (const [, dependency] of value.matchAll(/var\(\s*--kiln-([\w-]+)/g)) used.add(dependency);
    });
  }
  sheet.walkDecls(/^--kiln-/, (decl) => {
    if (!used.has(decl.prop.slice("--kiln-".length))) decl.remove();
  });
  return sheet.toString();
}
