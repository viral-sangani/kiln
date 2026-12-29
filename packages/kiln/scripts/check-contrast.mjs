// Check Kiln's colour tokens against WCAG 2.2 contrast minimums, in Light and in Dark, for every theme.
// It reads each theme's tokens (src/themes/<theme>/tokens.css), so run it after any retheme:
//   pnpm --filter @kilnui/react check:contrast                 every theme
//   pnpm --filter @kilnui/react check:contrast --theme glass   one theme
// The Badge and Avatar pairs below mirror the shared component formulas (Glass re-exports Porcelain's components).
// Trying another signal hue (the --kiln-signal-hue dial)?  pnpm --filter @kilnui/react check:contrast --hue 160
//
// Translucent themes. A theme listed in BACKDROPS has glass surfaces: its page is opaque, but panel, float, contrast
// and the washes carry alpha and show whatever is behind them. Each pair is then checked over every backdrop in the
// range the theme supports (a grid of OKLCH colours, plus its own page and its ambient light), and the worst one
// counts. Blur only averages the backdrop, so the worst single colour is a safe bound; saturate() pushes colours
// toward the gamut edge, which the grid's high-chroma, gamut-clipped samples cover.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const arg = (flag) => {
  const at = process.argv.indexOf(flag);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const themes = join(here, "../src/themes");
const available = readdirSync(themes).filter((id) => existsSync(join(themes, id, "theme.json")));
const requested = arg("--theme");
if (process.argv.includes("--theme") && !available.includes(requested)) throw new Error(`--theme takes one of ${available.join(", ")}`);
const THEME_IDS = requested ? [requested] : available;
const hueArg = arg("--hue");
const hueOverride = hueArg === undefined ? undefined : Number(hueArg);
if (hueArg !== undefined && !Number.isFinite(hueOverride)) throw new Error("--hue takes a number of degrees, e.g. --hue 160");

// The backdrops a glass theme promises AA over (see the theme's tokens.css): OKLCH lightness steps, every 30° of hue,
// chroma 0, 0.1 and 0.2.
const grid = (lightness) => lightness.flatMap((L) => [0, 0.1, 0.2].flatMap((C) => (C === 0 ? [{ L, C, h: 0, a: 1 }] : Array.from({ length: 12 }, (_, i) => ({ L, C, h: i * 30, a: 1 })))));
const BACKDROPS = {
  glass: { light: grid([0.7, 0.8, 0.9, 1]), dark: grid([0, 0.1, 0.2, 0.3, 0.4, 0.45]) },
};

function loadTheme(id) {
  const css = readFileSync(join(themes, id, "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const block = (selector) => {
    const body = css.match(new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";
    return Object.fromEntries([...body.matchAll(/--kiln-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  };
  const root = block(":root");
  if (hueOverride !== undefined) root["signal-hue"] = String(((hueOverride % 360) + 360) % 360);
  const modes = { light: root, dark: { ...root, ...block(".dark") } };
  // A theme that answers prefers-reduced-transparency is checked with those values too.
  const reduced = css.match(/@media\s*\(prefers-reduced-transparency:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1];
  if (reduced) {
    const inner = (selector) => Object.fromEntries([...(reduced.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "").matchAll(/--kiln-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    modes["light, reduced transparency"] = { ...modes.light, ...inner(":root") };
    modes["dark, reduced transparency"] = { ...modes.dark, ...inner("\\.dark") };
  }
  return modes;
}
if (hueOverride !== undefined) console.log(`Signal hue: ${((hueOverride % 360) + 360) % 360}`);

/**
 * Substitute var(--kiln-*) and evaluate the CSS math in it (calc, min, max, clamp and bare parentheses, over plain
 * numbers) so every value becomes a literal. A calc() result is wrapped into 0..360, as a hue would be; lightness and
 * chroma results already sit inside that range.
 */
const MATH = /(?<![\w-])(calc|min|max|clamp)?\(([^()]*)\)/;
const arithmetic = (expr) => {
  if (!/^[\d.\s+\-*/eE]+$/.test(expr)) throw new Error(`Cannot evaluate CSS math: ${expr}`);
  return Function(`"use strict"; return (${expr});`)();
};
function evaluate(value) {
  let out = value;
  for (let m = out.match(MATH); m && (m[1] || /^[\d.\s+\-*/,eE]+$/.test(m[2])); m = out.match(MATH)) {
    const args = m[2].split(",").map(arithmetic);
    const fn = m[1] ?? "";
    const n = fn === "min" ? Math.min(...args) : fn === "max" ? Math.max(...args) : fn === "clamp" ? Math.min(Math.max(args[1], args[0]), args[2]) : args[0];
    out = out.slice(0, m.index) + String(fn === "calc" ? ((n % 360) + 360) % 360 : n) + out.slice(m.index + m[0].length);
  }
  return out;
}
function resolve(theme, value, depth = 0) {
  if (depth > 8) throw new Error(`Token cycle near ${value}`);
  return evaluate(value.replace(/var\(--kiln-([\w-]+)\)/g, (_, name) => resolve(theme, theme[name] ?? "", depth + 1)));
}

// OKLCH -> sRGB (gamma-encoded, 0..1), alpha compositing in sRGB, WCAG relative luminance.
const parse = (s) => {
  const m = s.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)/);
  if (!m) throw new Error(`Not an oklch() colour: ${s}`);
  return { L: +m[1], C: +m[2], h: +m[3], a: m[4] === undefined ? 1 : +m[4] };
};
const toSrgb = ({ L, C, h }) => {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((v) => Math.min(1, Math.max(0, v)))
    .map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
};
const linear = (rgb) => rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const lum = (rgb) => {
  const [r, g, b] = linear(rgb);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (x, y) => {
  const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};
const over = (c, under) => toSrgb(c).map((v, i) => c.a * v + (1 - c.a) * under[i]);
const WHITE = [1, 1, 1];

// Chart series must look different, not only contrast: distance is OKLab ΔE ×100 between the colours as shown, for
// normal vision and under simulated protanopia and deuteranopia (the Machado, Oliveira and Fernandes 2009 matrices at
// severity 1, applied to linear sRGB).
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const oklabOf = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const seenAs = (rgb, kind) => (kind ? CVD[kind].map((row) => Math.min(1, Math.max(0, row.reduce((sum, k, i) => sum + k * linear(rgb)[i], 0)))) : linear(rgb));
const deltaE = (x, y, kind) => {
  const [p, q] = [x, y].map((rgb) => oklabOf(seenAs(rgb, kind)));
  return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
// color-mix(in oklab, x t, y) of two colours as shown (sRGB).
const fromOklab = ([L, a, b]) => toSrgb({ L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI });
const mixOklab = (x, y, t) => {
  const [p, q] = [x, y].map((rgb) => oklabOf(linear(rgb)));
  return fromOklab(p.map((v, i) => v * t + q[i] * (1 - t)));
};
const srgbMix = (x, y, t) => x.map((v, i) => v * t + y[i] * (1 - t));
const toLabColour = ({ L, C, h }) => toSrgb({ L, C, h });

// [foreground, background, minimum]. "white" is literal white. Backgrounds in DIRECT sit straight on the backdrop
// (in an opaque theme, that is the panel); every other translucent background (inset, tint, the washes) sits on the
// panel.
const DIRECT = new Set(["page", "backdrop", "panel", "float", "contrast", "spotlight", "signal", "critical"]);
const PAIRS = [
  ...["page", "backdrop", "panel", "sheet", "float", "inset", "tint"].flatMap((bg) => [["ink", bg, 4.5], ["ink-muted", bg, 4.5]]),
  ...["page", "backdrop", "panel", "sheet", "float", "inset"].map((bg) => ["ink-faint", bg, 4.5]),
  ["signal-ink", "signal-wash", 4.5], ["signal-ink", "panel", 4.5],
  ["positive-ink", "positive-wash", 4.5], ["positive-ink", "panel", 4.5],
  ["caution-ink", "caution-wash", 4.5], ["caution-ink", "panel", 4.5],
  ["critical-ink", "critical-wash", 4.5], ["critical-ink", "panel", 4.5],
  ["ai-ink", "ai-wash", 4.5], ["ai-ink", "panel", 4.5],
  ["on-contrast", "contrast", 4.5], ["on-spotlight", "spotlight", 4.5],
  ["code-keyword", "panel", 4.5], ["code-string", "panel", 4.5], ["code-keyword", "inset", 4.5], ["code-string", "inset", 4.5],
  // Non-text: focus rings, selected outlines, the critical icon, white glyphs on the signal fill.
  ["signal", "page", 3], ["signal", "panel", 3], ["signal", "float", 3], ["critical", "panel", 3], ["white", "signal", 3],
];

/** All the oklch() colours in a token value (gradient stops, layered images). */
const stops = (value) => [...value.matchAll(/oklch\([^)]*\)/g)].map((m) => parse(m[0]));

/** Every check for one theme in one mode, measured over one backdrop colour B (sRGB). Returns [label, ratio, min]. */
function measure(theme, mode, B, glass) {
  const color = (k) => parse(resolve(theme, theme[k]));
  const out = [];
  const check = (label, fg, bg, min) => out.push([label, ratio(fg, bg), min]);
  const panel = over(color("panel"), B);
  const surface = (k) => {
    if (k === "white") return WHITE;
    const c = color(k);
    if (c.a === 1) return toSrgb(c);
    return over(c, DIRECT.has(k) ? B : panel);
  };
  const on = (fg, bg) => (fg === "white" ? WHITE : color(fg).a < 1 ? over(color(fg), bg) : toSrgb(color(fg)));
  for (const [fg, bg, min] of PAIRS) check(`${fg} on ${bg}`, on(fg, surface(bg)), surface(bg), min);

  // Avatar initials (Avatar, AvatarGroup): the tile is color-mix(in srgb) of the hue into the panel (16% Light, 24%
  // Dark), and the letter is the hue's -ink token. Mixing into a translucent panel and then showing it over B is the
  // same as mixing into the panel as shown, so `panel` here is already composited.
  for (const hue of ["signal", "positive", "caution"]) {
    const tile = srgbMix(toSrgb(color(hue)), panel, mode === "light" ? 0.16 : 0.24);
    check(`avatar initial, ${hue}`, toSrgb(color(`${hue}-ink`)), tile, 4.5);
  }
  // Badge tones (feedback/badge.tsx). Soft: the text is the hue mixed into ink (62%) on the hue's wash; Accent uses
  // signal-ink. Solid: a deep fill (80% hue into ink, or signal-ink) under on-contrast; Warning is amber under a dark mix.
  const ink = toSrgb(color("ink"));
  const onContrast = toSrgb(color("on-contrast"));
  const washOf = (hue) => over(color(`${hue}-wash`), panel);
  check("badge soft success", srgbMix(toSrgb(color("positive")), ink, 0.62), washOf("positive"), 4.5);
  check("badge soft warning", srgbMix(toSrgb(color("caution")), ink, 0.62), washOf("caution"), 4.5);
  check("badge soft danger", srgbMix(toSrgb(color("critical")), ink, 0.62), washOf("critical"), 4.5);
  check("badge soft accent", toSrgb(color("signal-ink")), washOf("signal"), 4.5);
  check("badge solid success", onContrast, srgbMix(toSrgb(color("positive")), ink, 0.8), 4.5);
  check("badge solid danger", onContrast, srgbMix(toSrgb(color("critical")), ink, 0.8), 4.5);
  check("badge solid accent", onContrast, toSrgb(color("signal-ink")), 4.5);
  check("badge solid warning", srgbMix(toSrgb(color("caution")), [0, 0, 0], 0.25), toSrgb(color("caution")), 4.5);
  for (const token of ["glass-action", "glass-destructive"]) {
    if (theme[token]) check(`white on ${token}`, WHITE, toSrgb(color(token)), 4.5);
  }

  // Destructive button: white label on critical mixed with black (85% in Light, 72% in Dark).
  check("white on destructive button", WHITE, toSrgb(color("critical")).map((v) => v * (mode === "light" ? 0.85 : 0.72)), 4.5);
  // A translucent tint sits on float too, in menus and popovers: text on it must still read there.
  if (color("tint").a < 1) {
    const tintOnFloat = over(color("tint"), surface("float"));
    for (const fg of ["ink", "ink-muted"]) check(`${fg} on tint over float`, on(fg, tintOnFloat), tintOnFloat, 4.5);
  }
  // Alert banner (feedback/alert-banner.tsx): in Dark the fill is the status colour mixed into transparent over the
  // panel (signal 18%, positive 20%, caution 18%, critical 20%), under the status ink. Light uses the -wash tokens above.
  if (mode === "dark") {
    for (const [hue, share] of [["signal", 0.18], ["positive", 0.2], ["caution", 0.18], ["critical", 0.2]]) {
      check(`alert banner, ${hue}`, toSrgb(color(`${hue}-ink`)), over({ ...color(hue), a: share }, panel), 4.5);
    }
  }
  // Chart marks are 3:1 on the panel; treemap tiles mix a series into inset, 32% at most, under ink labels.
  [1, 2, 3, 4, 5].forEach((n) => check(`series ${n} on panel`, toSrgb(color(`viz-${n}`)), panel, 3));
  [1, 2, 3, 4, 5].forEach((n) => check(`ink on treemap tile, series ${n}`, ink, mixOklab(toSrgb(color(`viz-${n}`)), surface("inset"), 0.32), 4.5));
  // Pie chart prints a slice's share on series 1 with 12% ink in it. PlannerCalendar's plum event and Bookshelf's clay cloth mix a chart hue
  // into their ground for the fill and into ink (40%) for the text.
  check("a share on series 1", onContrast, mixOklab(toSrgb(color("viz-1")), ink, 0.88), 4.5);
  check("planner event, plum", mixOklab(toSrgb(color("viz-5")), ink, 0.4), mixOklab(toSrgb(color("viz-5")), panel, 0.16), 4.5);
  check("book, clay", mixOklab(toSrgb(color("viz-2")), ink, 0.4), mixOklab(toSrgb(color("viz-2")), onContrast, 0.22), 4.5);

  // Primary button. An upper layer (such as Porcelain's sheen in Dark) sits on the lower gradient.
  // Check each stop against every stop beneath it, with the backdrop under the bottom layer.
  const layers = resolve(theme, theme["button-primary-fill"]).split(/,\s*(?=linear-gradient\()/);
  const fills = layers.reduceRight((under, layer) => stops(layer).flatMap((stop) => under.map((bg) => over(stop, bg))), [B]);
  if (!fills.length) throw new Error("Expected an OKLCH gradient for --kiln-button-primary-fill");
  fills.forEach((fill, i) => {
    check(`on-contrast on primary fill stop ${i + 1}`, onContrast, fill, 4.5);
    // Button's active state tints the fill with 14% on-contrast (8% on hover).
    check(`pressed primary fill stop ${i + 1}`, onContrast, srgbMix(onContrast, fill, 0.14), 4.5);
  });

  if (glass) {
    // The sheen material.css lays on glass faces, at its brightest (the top edge), over panel and float.
    const sheen = stops(theme["glass-sheen"] ?? "")[0];
    if (sheen) {
      for (const bg of ["panel", "float"]) {
        const lit = over(sheen, surface(bg));
        for (const fg of ["ink", "ink-muted", "ink-faint", "signal-ink"]) check(`${fg} on ${bg} under the sheen`, on(fg, lit), lit, 4.5);
      }
    }
    // The WebGL glass (liquid/surfaces.tsx): Button, IconButton and Card draw their own glass, a tint over the bent,
    // frosted backdrop. The tokens mirror the least cover it gives. Bending only moves backdrop pixels around, so the
    // worst backdrop still bounds it. Text and the hover tint must hold on it.
    // Menus, popovers and dialogs wear --kiln-glass-clear-fill-float; a dialog's glass lies over its scrim as well.
    const scrimmed = over(color("scrim"), B);
    for (const [token, label, back] of [
      ["glass-clear-fill", "glass control", B],
      ["glass-clear-fill-card", "glass card", B],
      ["glass-clear-fill-float", "glass menu or popover", B],
      ["glass-clear-fill-float", "glass dialog on scrim", scrimmed],
    ]) {
      if (!theme[token]) continue;
      const fill = over(parse(resolve(theme, theme[token])), back);
      for (const fg of ["ink", "ink-muted", "ink-faint", "signal-ink"]) check(`${fg} on ${label}`, on(fg, fill), fill, 4.5);
      const tinted = over(color("tint"), fill);
      for (const fg of ["ink", "ink-muted"]) check(`${fg} on tint over ${label}`, on(fg, tinted), tinted, 4.5);
    }
  }
  return out;
}

/** The ambient light material.css paints on bg-page and bg-backdrop: each wash at full strength over its surface. */
function ambientChecks(theme) {
  const color = (k) => parse(resolve(theme, theme[k]));
  const out = [];
  for (const base of ["page", "backdrop"]) {
    stops(theme["glass-ambient"] ?? "").filter((s) => s.a > 0).forEach((wash, i) => {
      const bg = over(wash, toSrgb(color(base)));
      for (const fg of ["ink", "ink-muted", "ink-faint", "signal-ink"]) out.push([`${fg} on ${base} under ambient ${i + 1}`, ratio(toSrgb(color(fg)), bg), 4.5]);
      out.push([`signal on ${base} under ambient ${i + 1}`, ratio(toSrgb(color("signal")), bg), 3]);
    });
  }
  return out;
}

/** Glass themes also promise their backdrops sit inside the range: the page and every ambient wash over it. */
function backdropsFor(id, mode, theme) {
  const range = BACKDROPS[id]?.[mode];
  if (!range) return { glass: false, list: [{ label: "panel", rgb: toSrgb(parse(resolve(theme, theme.panel))) }] };
  const page = toSrgb(parse(resolve(theme, theme.page)));
  const ambient = stops(theme["glass-ambient"] ?? "").filter((s) => s.a > 0).map((s, i) => ({ label: `ambient ${i + 1} on page`, rgb: over(s, page) }));
  const grid = range.map((c) => ({ label: `oklch(${c.L} ${c.C} ${c.h})`, rgb: toLabColour(c) }));
  return { glass: true, list: [{ label: "page", rgb: page }, ...ambient, ...grid] };
}

let failures = 0;
for (const id of THEME_IDS) {
  const modes = loadTheme(id);
  for (const [mode, theme] of Object.entries(modes)) {
    const base = mode.startsWith("dark") ? "dark" : "light";
    const { glass, list } = backdropsFor(id, base, theme);
    console.log(`\n${id} · ${mode}${glass ? ` (worst of ${list.length} backdrops)` : ""}`);
    // Worst ratio of each check across the backdrops.
    const worst = new Map();
    for (const B of list) {
      for (const [label, r, min] of measure(theme, base, B.rgb, glass)) {
        const was = worst.get(label);
        if (!was || r < was.r) worst.set(label, { r, min, at: B.label });
      }
    }
    if (glass) for (const [label, r, min] of ambientChecks(theme)) worst.set(label, { r, min, at: "" });
    for (const [label, { r, min, at }] of worst) {
      if (r < min) failures++;
      const where = glass && at ? `  over ${at}` : "";
      console.log(`  ${r >= min ? "pass" : "FAIL"}  ${label}`.padEnd(50) + `${r.toFixed(2)}:1 (needs ${min})${r < min ? where : ""}`);
    }

    // Chart series must look different, not only contrast (independent of the backdrop). Neighbours in the order sit
    // 15 apart to normal vision and 8 apart to protan and deutan vision. Series 2 to 5 sit 8 from the status solids,
    // which keep their meaning (series 1 is the signal colour, so it moves with the --hue dial).
    const color = (k) => parse(resolve(theme, theme[k]));
    const series = [1, 2, 3, 4, 5].map((n) => toSrgb(color(`viz-${n}`)));
    for (let i = 0; i + 1 < series.length; i++) {
      const normal = deltaE(series[i], series[i + 1]);
      const blind = Math.min(deltaE(series[i], series[i + 1], "protan"), deltaE(series[i], series[i + 1], "deutan"));
      const ok = normal >= 15 && blind >= 8;
      if (!ok) failures++;
      console.log(`  ${ok ? "pass" : "FAIL"}  series ${i + 1} and ${i + 2} apart`.padEnd(50) + `ΔE ${normal.toFixed(1)}, colour-blind ${blind.toFixed(1)} (needs 15, 8)`);
    }
    for (let i = 1; i < series.length; i++) {
      const [status, d] = ["positive", "caution", "critical"].map((k) => [k, deltaE(series[i], toSrgb(color(k)))]).sort((x, y) => x[1] - y[1])[0];
      if (d < 8) failures++;
      console.log(`  ${d >= 8 ? "pass" : "FAIL"}  series ${i + 1} clear of status colours`.padEnd(50) + `ΔE ${d.toFixed(1)} from ${status} (needs 8)`);
    }
  }
}

if (failures) {
  console.error(`\n${failures} pair(s) below the minimum.`);
  process.exit(1);
}
console.log("\nAll pairs pass.");
