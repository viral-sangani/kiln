/*
 * Scopes a theme's stylesheet to part of a page. The playground's shell is always Porcelain: neutral, so the chrome
 * never competes with what it shows. A theme like Liquid Glass then applies only inside a preview stage
 * ([data-kiln-stage="<theme>"]) and inside the layers a preview opens (menus, dialogs, tooltips, which portal to
 * <body>; src/gallery/stage.ts marks them [data-kiln-stage-layer="<theme>"]).
 *
 * vite.config.ts runs this on the theme's own files (the ones its styles.css imports with "./": tokens.css,
 * material.css ...) when the playground imports `virtual:kiln-stage/<theme>.css`. The rewrite is small because those
 * files are: token blocks on :root and .dark, and rules hung off Kiln's utility classes.
 *
 *   :root { --kiln-page: ... }      ->  :is(<scope>) { ... }                   (the theme's token values)
 *   .dark { ... }                   ->  .dark :is(<scope>), :is(<scope>).dark { ... }
 *   .bg-float { ... }               ->  :where(<scope>) .bg-float, .bg-float:where(<scope>) { ... }
 *
 * A theme whose previews stand on a dark photo (PHOTO_STAGES) gets one more pair of rules in Light (`onPhoto`): its
 * Dark values for what sits straight on the photo (ink, lines, tints, washes) on the preview itself, and its Light
 * values back on the light surfaces inside it. Dark needs nothing: its values are made for a dark page.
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
      if (sel === dark) return [`${dark} ${s}`, `${s}${dark}`];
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

/** The themes whose previews stand on a dark photo in both modes (src/styles/glass.css). */
const PHOTO_STAGES = new Set(["glass"]);

/** A preview of `theme` on its photo in Light: a stage that is not a reference (data-kiln-stage-mode) and not under .dark. */
export const lightPhotoStage = (theme: string) => `[data-kiln-stage="${theme}"]:not([data-kiln-stage-mode]):not(.dark *)`;

/**
 * The light surfaces inside a preview on a photo, which take Light's values back: panels, menus, pages and backdrops (with
 * or without an alpha, e.g. bg-panel/85), and glass the WebGL layer tinted light. Two controls draw their light fill
 * beside the label rather than around it: a segment or a tab whose thumb is a child laid under its label, and a group
 * whose one thumb slides under the checked option (Theme toggle).
 */
export const LIGHT_SURFACES = [
  '[class*="bg-panel"], [class*="bg-float"], [class*="bg-page"], [class*="bg-backdrop"], [data-glass-tone="light"]',
  ":has(> .absolute.inset-0:is(.bg-panel, .bg-float))",
  ':has(> .absolute:is(.bg-panel, .bg-float)) > [aria-checked="true"]',
].join(", ");

/** The tokens that colour what sits on a surface rather than the surface: text, lines, fills and washes. */
const ON_SURFACE = /^--kiln-(ink(-muted|-faint)?|line(-soft|-faint)?|tint|inset|rail(-strong)?|(signal|positive|caution|critical|ai)-(ink|wash))$/;

/** The custom properties declared in the first top-level rule for `selector` in `css`, in order. */
function declarationsOf(css: string, selector: string): [string, string][] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === "{") {
      if (depth === 0 && src.slice(src.lastIndexOf("}", i) + 1, i).trim() === selector) {
        const end = src.indexOf("}", i);
        return [...src.slice(i + 1, end).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
      }
      depth++;
    } else if (src[i] === "}") depth--;
  }
  return [];
}

/**
 * For a theme whose previews stand on a dark photo, the rules that keep Light readable there (see the top of this file), from
 * its tokens.css; "" for any other theme. Dark's on-surface values go on the preview, Light's come back on the
 * light surfaces inside it.
 */
export function onPhoto(theme: string, tokensCss: string): string {
  if (!PHOTO_STAGES.has(theme)) return "";
  const pick = (selector: string) =>
    declarationsOf(tokensCss, selector)
      .filter(([name]) => ON_SURFACE.test(name))
      .map(([name, value]) => `  ${name}: ${value};`)
      .join("\n");
  const stage = lightPhotoStage(theme);
  return `:is(${stage}) {\n${pick(".dark")}\n}\n:where(${stage}) :is(${LIGHT_SURFACES}) {\n${pick(":root")}\n}\n`;
}
