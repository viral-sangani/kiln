#!/usr/bin/env node
/*
 * Re-vendors Arc's free (MIT) components and blocks into this folder, for the playground's "original" comparison
 * previews. Run from the repo root with a checkout of https://github.com/kuratlielia/uiarc at the pinned commit:
 *
 *   node apps/playground/src/originals/arc/vendor.mjs <path-to-uiarc-checkout>
 *
 * What it changes on the way (everything else is upstream, byte for byte):
 * - `@/...` imports become relative; `@radix-ui/react-*` and `next/image` point at the local shims in ./shims, so the
 *   playground needs no new dependency; `createPortal(x, document.body)` renders into the preview's scoped portal host.
 * - Dark-mode selectors (`:root[data-theme="dark"]`) become `[data-arc-theme="dark"]`, set by ArcScope (scope.tsx),
 *   and foundation.css's `:root` tokens are scoped to `.arc-scope`, so Arc's styles never touch Kiln's page.
 * - Arc's sample people, brands and photos are swapped for invented ones: Arc's terms say its sample content "is not
 *   licensed for your product" (docs/arc-license-review.md). lib/media.ts is Kiln's own file, not copied.
 * - Each file gets an attribution header. Arc Pro is never used.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT = "8302b52ed9dc79ae7ca699b158a98dfdf09656f7";
const here = dirname(fileURLToPath(import.meta.url));
const src = process.argv[2];
if (!src || !existsSync(join(src, "registry"))) {
  console.error("usage: node vendor.mjs <path-to-uiarc-checkout>");
  process.exit(1);
}
const head = execFileSync("git", ["-C", src, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (head !== COMMIT) {
  console.error(`expected uiarc at ${COMMIT}, found ${head}`);
  process.exit(1);
}

const out = join(here, "vendor");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/** Arc's sample people, each swapped for an invented one (name, then id and email slug). */
const PEOPLE = [
  ["Emma Collins", "Ines Marlow"],
  ["Marcus Johnson", "Tobias Renn"],
  ["Jasmine Brooks", "Priya Okafor"],
  ["Olivia Bennett", "Lena Vasquez"],
  ["Sofia Ramirez", "Mira Castell"],
  ["Ryan Sullivan", "Owen Pike"],
  ["Hannah Walsh", "Noor Ellis"],
  ["Chloe Nguyen", "June Takeda"],
  ["Ava Mitchell", "Rosa Ferrand"],
  ["Daniel Kim", "Theo Banks"],
  ["Jordan Reyes", "Sam Okoro"],
  ["Mateo Alvarez", "Dario Silva"],
  ["Tyler Hayes", "Felix Grant"],
  ["Andre Williams", "Kofi Mensah"],
  ["Nathan Cole", "Ethan Vale"],
  ["Diane Foster", "Clara Wyn"],
];
const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");
const first = (name) => name.split(" ")[0];
/** Arc's sample brands and domains. */
const BRANDS = [
  ["northwind.studio", "tidewell.studio"],
  ["Northwind", "Tidewell"],
  ["northwind", "tidewell"],
  ["Halden", "Fernway"],
  ["halden", "fernway"],
  // A real CRM in the hero copy and workflow, and a real-looking domain in the product shot.
  ["HubSpot", "Halyard"],
  ["hubspot", "halyard"],
  ["app.lumen.so", "app.lumen.example"],
];

/** Arc's sample brands in the blocks (real companies, drawn from logo files Arc does not license), swapped for invented ones.
 * Sign-in providers (GitHub, Google, Apple) stay: those buttons name a real provider on purpose. */
const BLOCK_BRANDS = ["Linear", "Raycast", "Vercel", "Loom", "Supabase", "Framer", "Notion", "Figma", "Stripe", "Slack"];
const BLOCK_BRAND_SWAPS = ["Orbitry", "Tallow", "Pinecrest", "Quarry", "Basalt", "Kestrel", "Marlin", "Juniper", "Copperleaf", "Driftwood"];
/** Fictional studios in the changelog's sample captions. */
const CAPTIONS = [
  ["Oda Lindqvist Ceramics, Bergen", "Kiln Row Ceramics"],
  ["Studio Varga, Budapest", "Studio Ostrow"],
  ["Ferment Lab, Lyon", "Cellar Nine"],
  ["Maison Aubert, Montréal", "Atelier Brume"],
];

/** Arc's arch mark, drawn in a few blocks, swapped for a plain stacked-bars mark. */
const MARKS = [
  ["M9 48V29C9 15 19 7 32 7s23 8 23 22v19", "M10 48h44"],
  ["M20 48V31c0-8 5-13 12-13s12 5 12 13v17", "M18 34h28"],
  ["M32 38v10", "M26 20h12"],
  ["M3 15a7 7 0 0 1 14 0", "M3 15h14M6 10h8"],
  ['cx="10" cy="15" r="1.75"', 'cx="10" cy="5" r="1.75"'],
];

function scrubContent(text, path) {
  for (const [from, to] of MARKS) text = text.replaceAll(from, to);
  // The Arc name in sample copy (headings, brand defaults, FAQ answers) becomes the invented brand; comments keep it.
  if (path.startsWith("registry/blocks/")) {
    BLOCK_BRANDS.forEach((brand, i) => {
      text = text.replace(new RegExp(`(["'\\s>])${brand}(?=["'\\s<,.])`, "g"), `$1${BLOCK_BRAND_SWAPS[i]}`);
      text = text.replaceAll(`/block-logos/${brand.toLowerCase()}`, `/block-logos/${BLOCK_BRAND_SWAPS[i].toLowerCase()}`);
    });
    for (const [from, to] of CAPTIONS) text = text.replaceAll(from, to);
    // GitHub stays on sign-in buttons as a provider, but in the logo marquee it is a sample brand.
    if (path.endsWith("logo-marquee.tsx")) text = text.replace('name: "GitHub"', 'name: "Halyard"').replaceAll("/block-logos/github", "/block-logos/halyard");
    text = text
      .split("\n")
      .map((line) => (/^\s*(\/\/|\/?\*)/.test(line) || /^\s*\{\/\*/.test(line) ? line : line.replace(/\bArc\b(?!\w)/g, "Fernway")))
      .join("\n");
  }
  for (const [from, to] of PEOPLE) {
    text = text.replaceAll(from, to).replaceAll(slug(from), slug(to));
    text = text.replace(new RegExp(`\\b${first(from)}\\b(?=[\\s'’,.!?:;)"]|$)`, "g"), first(to));
    text = text.replace(new RegExp(`\\b${first(from).toLowerCase()}@`, "g"), `${first(to).toLowerCase()}@`);
  }
  for (const [from, to] of BRANDS) text = text.replaceAll(from, to);
  return text;
}

const header = (path) =>
  `/* From Arc (https://github.com/kuratlielia/uiarc), ${path} @ ${COMMIT.slice(0, 7)}. MIT, Copyright (c) 2026 Elia Kuratli; see ../NOTICE.md.\n` +
  ` * Vendored for the playground's comparison previews by vendor.mjs: imports, dark-mode scope and sample content changed. */\n`;

function rewriteScript(text, fileOut) {
  const rel = (target) => {
    let r = relative(dirname(fileOut), target).replaceAll("\\", "/");
    if (!r.startsWith(".")) r = `./${r}`;
    return r;
  };
  text = text.replace(/(["'])@\/([^"']+)\1/g, (_, q, p) => `${q}${rel(join(out, p))}${q}`);
  text = text.replace(/(["'])@radix-ui\/react-([a-z-]+)\1/g, (_, q, p) => `${q}${rel(join(here, "shims", "radix", p))}${q}`);
  text = text.replace(/(["'])next\/image\1/g, (_, q) => `${q}${rel(join(here, "shims", "next-image"))}${q}`);
  if (/createPortal\(/.test(text) && /document\.body\)/.test(text)) {
    text = text.replace(/import \{ createPortal \} from "react-dom";/, `import { createArcPortal as createPortal } from "${rel(join(here, "shims", "portal"))}";`);
    text = text.replace(/,\s*document\.body\)/g, ")");
  }
  // Files in Arc's public folder are not vendored: route their URLs through ../media.ts (generated artwork).
  if (/["`(]\/(media|block-logos)\//.test(text)) {
    text = text.replace(/"(\/media\/photos\/([a-z-]+)\.jpg)", alt: "[^"]*"/g, (_, url, id) => `mediaUrl("${url}"), alt: "Illustration: ${id.replace(/-/g, " ")}"`);
    text = text.replace(/"(\/(?:media|block-logos)\/[^"]+)"/g, 'mediaUrl("$1")');
    text = text.replace(/`url\(\/block-logos\/\$\{(\w+)\}\.svg\)`/g, '`url("${mediaUrl(`/block-logos/${$1}.svg`)}")`');
    const imp = `import { mediaUrl } from "${rel(join(here, "media"))}";\n`;
    text = text.startsWith('"use client";') ? text.replace('"use client";\n', `"use client";\n${imp}`) : imp + text;
  }
  return text;
}

function rewriteCss(text) {
  return text
    .replaceAll(':global(:root[data-theme="dark"])', ':global([data-arc-theme="dark"])')
    .replaceAll(':global([data-theme="dark"])', ':global([data-arc-theme="dark"])');
}

function copyTree(fromDir, toDir, base) {
  for (const name of readdirSync(fromDir)) {
    const from = join(fromDir, name);
    const to = join(toDir, name);
    const path = `${base}/${name}`;
    if (statSync(from).isDirectory()) {
      mkdirSync(to, { recursive: true });
      copyTree(from, to, path);
      continue;
    }
    if (path === "registry/foundation.css" || path === "lib/media.ts") continue;
    let text = readFileSync(from, "utf8");
    if (/\.(tsx?|mts)$/.test(name)) text = rewriteScript(text, to);
    else if (name.endsWith(".css")) text = rewriteCss(text);
    else {
      cpSync(from, to);
      continue;
    }
    writeFileSync(to, header(path) + scrubContent(text, path));
  }
}

mkdirSync(join(out, "registry"), { recursive: true });
mkdirSync(join(out, "lib"), { recursive: true });
copyTree(join(src, "registry"), join(out, "registry"), "registry");
copyTree(join(src, "lib"), join(out, "lib"), "lib");
// Arc's lib/media.ts holds its sample people and photos; Kiln's own ../media.ts stands in for it.
writeFileSync(join(out, "lib", "media.ts"), '/* Kiln stand-in for Arc\'s lib/media.ts (not copied): see ../../media.ts. */\nexport * from "../../media";\n');

// foundation.css, scoped: `:root` tokens apply inside `.arc-scope` only; dark values under [data-arc-theme="dark"].
// Accent variants are dropped (the previews use Arc's default neutral accent); the focus rules are scoped too.
{
  let css = readFileSync(join(src, "registry", "foundation.css"), "utf8");
  css = css.replace(/^:root\[data-(theme="dark"\]\[data-)?accent="(?!neutral)[a-z]+"\][^\n]*\n/gm, "");
  css = css.replace(/^:root\[data-theme="dark"\]\[data-accent="neutral"\]/gm, '.arc-scope[data-arc-theme="dark"]');
  css = css.replace(/^:root\[data-accent="neutral"\]/gm, ".arc-scope");
  css = css.replace(/^(\s*):root\[data-theme="dark"\]/gm, '$1.arc-scope[data-arc-theme="dark"]');
  css = css.replace(/^(\s*):root\b/gm, "$1.arc-scope");
  css = css.replace(/^:focus:not\(:focus-visible\),\n:is\(/m, ".arc-scope :focus:not(:focus-visible),\n.arc-scope :is(");
  css = css.replace(/^:focus-visible:not\(/m, ".arc-scope :focus-visible:not(");
  writeFileSync(join(here, "foundation.css"), header("registry/foundation.css").replace("../NOTICE.md", "NOTICE.md") + css);
}

const files = execFileSync("find", [out, "-type", "f"], { encoding: "utf8" }).trim().split("\n").length;
const digest = createHash("sha256").update(execFileSync("git", ["-C", src, "ls-tree", "-r", "HEAD", "registry", "lib"])).digest("hex").slice(0, 12);
console.log(`vendored ${files} files from uiarc@${COMMIT.slice(0, 7)} (tree ${digest}) into ${relative(process.cwd(), out)}`);
