// Check Kiln's colour tokens against WCAG 2.2 contrast minimums, in Light and in Dark.
// It reads the Porcelain theme's tokens (src/themes/porcelain/tokens.css), so run it after any retheme:
//   pnpm --filter @kiln/ui check:contrast
// The Badge and Avatar pairs below mirror Porcelain's component formulas; a new theme gets its own pairs.
// Trying another signal hue (the --kiln-signal-hue dial)?  pnpm --filter @kiln/ui check:contrast --hue 160
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/themes/porcelain/tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const block = (selector) => {
  const body = css.match(new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([\\s\\S]*?)\\n\\}`))?.[1] ?? "";
  return Object.fromEntries([...body.matchAll(/--kiln-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
};
const root = block(":root");
const hueAt = process.argv.indexOf("--hue");
if (hueAt > 0) {
  const hue = Number(process.argv[hueAt + 1]);
  if (!Number.isFinite(hue)) throw new Error("--hue takes a number of degrees, e.g. --hue 160");
  root["signal-hue"] = String(((hue % 360) + 360) % 360);
  console.log(`Signal hue: ${root["signal-hue"]}`);
}
const themes = { light: root, dark: { ...root, ...block(".dark") } };

/** Substitute var(--kiln-*) and evaluate simple calc(a ± b) so every value becomes a literal. */
function resolve(theme, value, depth = 0) {
  if (depth > 8) throw new Error(`Token cycle near ${value}`);
  const out = value.replace(/var\(--kiln-([\w-]+)\)/g, (_, name) => resolve(theme, theme[name] ?? "", depth + 1));
  return out.replace(/calc\(\s*(-?[\d.]+)\s*([+-])\s*([\d.]+)\s*\)/g, (_, a, op, b) => String(((op === "+" ? +a + +b : +a - +b) + 360) % 360));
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
// color-mix(in oklab, x t, y), from the tokens' own OKLCH values.
const labOf = ({ L, C, h }) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
const mixOklab = (x, y, t) => {
  const [L, a, b] = labOf(x).map((v, i) => v * t + labOf(y)[i] * (1 - t));
  return toSrgb({ L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI });
};

// [foreground, background, minimum]. Translucent backgrounds sit on the panel. "white" is literal white.
const PAIRS = [
  ...["page", "panel", "float", "inset", "tint"].flatMap((bg) => [["ink", bg, 4.5], ["ink-muted", bg, 4.5]]),
  ...["page", "panel", "float", "inset"].map((bg) => ["ink-faint", bg, 4.5]),
  ["signal-ink", "signal-wash", 4.5], ["signal-ink", "panel", 4.5],
  ["positive-ink", "positive-wash", 4.5], ["positive-ink", "panel", 4.5],
  ["caution-ink", "caution-wash", 4.5], ["caution-ink", "panel", 4.5],
  ["critical-ink", "critical-wash", 4.5], ["critical-ink", "panel", 4.5],
  ["ai-ink", "ai-wash", 4.5], ["ai-ink", "panel", 4.5],
  ["on-contrast", "contrast", 4.5],
  ["code-keyword", "panel", 4.5], ["code-string", "panel", 4.5], ["code-keyword", "inset", 4.5], ["code-string", "inset", 4.5],
  // Non-text: focus rings, selected outlines, the critical icon, white glyphs on the signal fill.
  ["signal", "page", 3], ["signal", "panel", 3], ["signal", "float", 3], ["critical", "panel", 3], ["white", "signal", 3],
];

let failures = 0;
for (const [name, theme] of Object.entries(themes)) {
  const color = (k) => parse(resolve(theme, theme[k]));
  const panel = toSrgb(color("panel"));
  const rgb = (k) => (k === "white" ? WHITE : color(k).a < 1 ? over(color(k), panel) : toSrgb(color(k)));
  console.log(`\n${name}`);
  for (const [fg, bg, min] of PAIRS) {
    const b = rgb(bg);
    const f = fg === "white" ? WHITE : color(fg).a < 1 ? over(color(fg), b) : toSrgb(color(fg));
    const r = ratio(f, b);
    if (r < min) failures++;
    console.log(`  ${r >= min ? "pass" : "FAIL"}  ${fg} on ${bg}`.padEnd(42) + `${r.toFixed(2)}:1 (needs ${min})`);
  }
  // Avatar initials (Avatar, AvatarStack): the tile is color-mix(in srgb) of the hue into the panel (16% Light, 24% Dark),
  // and the letter is the hue's -ink token.
  const srgbMix = (x, y, t) => x.map((v, i) => v * t + y[i] * (1 - t));
  for (const hue of ["signal", "positive", "caution"]) {
    const tile = srgbMix(toSrgb(color(hue)), panel, name === "light" ? 0.16 : 0.24);
    const letter = toSrgb(color(`${hue}-ink`));
    const r = ratio(letter, tile);
    if (r < 4.5) failures++;
    console.log(`  ${r >= 4.5 ? "pass" : "FAIL"}  avatar initial, ${hue}`.padEnd(42) + `${r.toFixed(2)}:1 (needs 4.5)`);
  }
  // Badge tones (feedback/badge.tsx). Soft: the text is the hue mixed into ink (62%) on the hue's wash; Accent uses
  // signal-ink. Solid: a deep fill (80% hue into ink, or signal-ink) under on-contrast; Warning is amber under a dark mix.
  const ink = toSrgb(color("ink"));
  const onContrast = toSrgb(color("on-contrast"));
  const washOf = (hue) => over(color(`${hue}-wash`), panel);
  const badgePairs = [
    ["soft success", srgbMix(toSrgb(color("positive")), ink, 0.62), washOf("positive")],
    ["soft warning", srgbMix(toSrgb(color("caution")), ink, 0.62), washOf("caution")],
    ["soft danger", srgbMix(toSrgb(color("critical")), ink, 0.62), washOf("critical")],
    ["soft accent", toSrgb(color("signal-ink")), washOf("signal")],
    ["solid success", onContrast, srgbMix(toSrgb(color("positive")), ink, 0.8)],
    ["solid danger", onContrast, srgbMix(toSrgb(color("critical")), ink, 0.8)],
    ["solid accent", onContrast, toSrgb(color("signal-ink"))],
    ["solid warning", srgbMix(toSrgb(color("caution")), [0, 0, 0], 0.25), toSrgb(color("caution"))],
  ];
  for (const [label, fg, bg] of badgePairs) {
    const r = ratio(fg, bg);
    if (r < 4.5) failures++;
    console.log(`  ${r >= 4.5 ? "pass" : "FAIL"}  badge ${label}`.padEnd(42) + `${r.toFixed(2)}:1 (needs 4.5)`);
  }
  // Destructive button: white label on critical mixed with black (85% in Light, 72% in Dark).
  const mix = name === "light" ? 0.85 : 0.72;
  const destructive = toSrgb(color("critical")).map((v) => v * mix);
  const r = ratio(WHITE, destructive);
  if (r < 4.5) failures++;
  console.log(`  ${r >= 4.5 ? "pass" : "FAIL"}  white on destructive button`.padEnd(42) + `${r.toFixed(2)}:1 (needs 4.5)`);
  // A translucent tint (Dark) sits on float too, in menus and popovers: text on it must still read there.
  if (color("tint").a < 1) {
    for (const fg of ["ink", "ink-muted"]) {
      const r = ratio(toSrgb(color(fg)), over(color("tint"), toSrgb(color("float"))));
      if (r < 4.5) failures++;
      console.log(`  ${r >= 4.5 ? "pass" : "FAIL"}  ${fg} on tint over float`.padEnd(42) + `${r.toFixed(2)}:1 (needs 4.5)`);
    }
  }
  // Alert banner (feedback/alert-banner.tsx): in Dark the fill is the status colour mixed into transparent over the
  // panel (signal 18%, positive 20%, caution 18%, critical 20%), under the status ink. Light uses the -wash tokens above.
  if (name === "dark") {
    for (const [hue, share] of [["signal", 0.18], ["positive", 0.2], ["caution", 0.18], ["critical", 0.2]]) {
      const r = ratio(toSrgb(color(`${hue}-ink`)), over({ ...color(hue), a: share }, panel));
      if (r < 4.5) failures++;
      console.log(`  ${r >= 4.5 ? "pass" : "FAIL"}  alert banner, ${hue}`.padEnd(42) + `${r.toFixed(2)}:1 (needs 4.5)`);
    }
  }
  // Chart series, --kiln-viz-1 to -5, in their fixed order. Each mark is 3:1 on the panel. Neighbours in the order sit
  // 15 apart to normal vision and 8 apart to protan and deutan vision. Series 2 to 5 sit 8 from the status solids,
  // which keep their meaning (series 1 is the signal colour, so it moves with the --hue dial). Treemap tiles mix a
  // series into inset, 40% at most, under ink labels (charts/treemap.tsx).
  const series = [1, 2, 3, 4, 5].map((n) => toSrgb(color(`viz-${n}`)));
  series.forEach((mark, i) => {
    const r = ratio(mark, panel);
    if (r < 3) failures++;
    console.log(`  ${r >= 3 ? "pass" : "FAIL"}  series ${i + 1} on panel`.padEnd(42) + `${r.toFixed(2)}:1 (needs 3)`);
  });
  for (let i = 0; i + 1 < series.length; i++) {
    const normal = deltaE(series[i], series[i + 1]);
    const blind = Math.min(deltaE(series[i], series[i + 1], "protan"), deltaE(series[i], series[i + 1], "deutan"));
    const ok = normal >= 15 && blind >= 8;
    if (!ok) failures++;
    console.log(`  ${ok ? "pass" : "FAIL"}  series ${i + 1} and ${i + 2} apart`.padEnd(42) + `ΔE ${normal.toFixed(1)}, colour-blind ${blind.toFixed(1)} (needs 15, 8)`);
  }
  for (let i = 1; i < series.length; i++) {
    const [status, d] = ["positive", "caution", "critical"].map((k) => [k, deltaE(series[i], toSrgb(color(k)))]).sort((x, y) => x[1] - y[1])[0];
    if (d < 8) failures++;
    console.log(`  ${d >= 8 ? "pass" : "FAIL"}  series ${i + 1} clear of status colours`.padEnd(42) + `ΔE ${d.toFixed(1)} from ${status} (needs 8)`);
  }
  [1, 2, 3, 4, 5].forEach((n) => {
    const r = ratio(toSrgb(color("ink")), mixOklab(color(`viz-${n}`), color("inset"), 0.4));
    if (r < 4.5) failures++;
    console.log(`  ${r >= 4.5 ? "pass" : "FAIL"}  ink on treemap tile, series ${n}`.padEnd(42) + `${r.toFixed(2)}:1 (needs 4.5)`);
  });
}

if (failures) {
  console.error(`\n${failures} pair(s) below the minimum.`);
  process.exit(1);
}
console.log("\nAll pairs pass.");
