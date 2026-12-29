#!/usr/bin/env node
/*
 * Builds the site (`pnpm --filter @kiln/playground build`): every page of every theme as finished HTML, ready to serve
 * as static files from dist/.
 *
 *   1. The browser's code (vite build), with a manifest of which file holds which module.
 *   2. The same app for Node (vite build --ssr src/entry-server.tsx), into node_modules/.cache.
 *   3. Every address rendered to HTML (entry-server.tsx lists them), written as dist/<path>.html, plus dist/404.html.
 *      Each page's <head> gets its title, description, canonical address and share card, the styles it paints with
 *      (page-css.mjs), and preloads for its own code, so nothing waits for a script to ask for it.
 *   4. What the host and machines read: _headers (caching and security, with the content security policy's hashes),
 *      _redirects (renamed components), sitemap.xml, robots.txt, llms.txt and the catalog's pages as Markdown.
 *   5. Size limits for the first load of a few pages, compressed (BUDGETS): a page over its limit fails the build.
 *   6. scripts/verify-css.mjs.
 *
 * KILN_FROM=dist builds against the compiled package (vite.config.ts). The host's settings are in cloudflare.config.ts.
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";
import { build } from "vite";
import { catalogPage } from "../../../packages/kiln/bin/catalog-page.mjs";
import retiredThemes from "../src/gallery/retired-themes.json" with { type: "json" };
import { pageCss } from "./page-css.mjs";

// The pages must not depend on the computer that builds them; this makes a slip show up the same everywhere.
process.env.TZ = "UTC";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const SERVER = join(ROOT, "node_modules/.cache/kiln-site-server");
const PACKAGE = join(ROOT, "../../packages/kiln");
const started = Date.now();
const seconds = () => `${((Date.now() - started) / 1000).toFixed(1)}s`;
const log = (message) => console.log(`build: ${message} (${seconds()})`);

/* 1, 2. The code ------------------------------------------------------------------------------------------------ */

const config = { root: ROOT, configFile: join(ROOT, "vite.config.ts"), logLevel: "warn" };
// What every page loads is one file: as fifty small ones, each a request with headers of its own, it takes a phone longer.
const oneShell = { codeSplitting: { groups: [{ name: "shell", tags: ["$initial"] }] } };
await build({ ...config, build: { manifest: true, rolldownOptions: { output: oneShell } } });
log("browser code built");
await build({ ...config, build: { ssr: "src/entry-server.tsx", outDir: SERVER, emptyOutDir: true, copyPublicDir: false, minify: false } });
log("server code built");

const manifest = JSON.parse(readFileSync(join(DIST, ".vite/manifest.json"), "utf8"));
rmSync(join(DIST, ".vite"), { recursive: true, force: true }); // Not for the public.
// The stylesheets Vite wrote into index.html move to the end of each page, which carries the rules it paints with itself
// (documentOf): on a slow phone the first paint then waits for the page alone.
const built = readFileSync(join(DIST, "index.html"), "utf8");
const siteStyles = [...built.matchAll(/^[ \t]*(<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>)\n/gm)];
const template = siteStyles.reduce((html, [line]) => html.replace(line, ""), built);
const serverEntry = readdirSync(SERVER).find((file) => /^entry-server\.m?js$/.test(file));
const server = await import(pathToFileURL(join(SERVER, serverEntry)).href);

/* 3. The pages -------------------------------------------------------------------------------------------------- */

const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
/** A module's file and every file it imports statically, as manifest entries' files. */
function filesOf(key, into = new Set()) {
  const chunk = manifest[key];
  if (!chunk || into.has(chunk.file)) return into;
  into.add(chunk.file);
  for (const next of chunk.imports ?? []) filesOf(next, into);
  return into;
}
/** The stylesheets a module and its static imports bring. */
function stylesOf(key, into = new Set(), seen = new Set()) {
  const chunk = manifest[key];
  if (!chunk || seen.has(key)) return into;
  seen.add(key);
  if (chunk.file.endsWith(".css")) into.add(chunk.file);
  for (const css of chunk.css ?? []) into.add(css);
  for (const next of chunk.imports ?? []) stylesOf(next, into, seen);
  return into;
}
const onEveryPage = filesOf(entryKey);
const stylesOnEveryPage = stylesOf(entryKey);

/**
 * A theme's own look and the modules it wears on a stage, found by name, so a new theme needs nothing here: the stage
 * stylesheets (`virtual:kiln-stage/<theme>.css`, src/styles/<theme>.css) and a skin (src/gallery/<theme>-surfaces.ts).
 */
function themeParts(theme) {
  if (theme === server.BASE_THEME) return { styles: [], modules: [] };
  const styles = new Set();
  const modules = new Set();
  for (const key of Object.keys(manifest)) {
    if (key.endsWith(`kiln-stage/${theme}.css`) || key === `src/styles/${theme}.css`) stylesOf(key, styles);
    if (key === `src/gallery/${theme}-surfaces.ts`) filesOf(key, modules);
  }
  return { styles: [...styles], modules: [...modules] };
}
// Resolve manifest entries once per theme, not once for each of its hundreds of pages. Both addresses of the
// overview need the skins' styles too. Its CSS-only samples have their own small stylesheet in Overview.tsx.
const parts = new Map(server.THEME_IDS.map((id) => [id, themeParts(id)]));
const sampleStyles = [...parts.values()].flatMap(({ styles, modules }) => modules.length ? styles : []);

/** How many of a category's previews to preload: what a phone brings to life at once (gallery/near.ts), so that takes no
 * further trip. The rest load as they near the screen. */
const CATEGORY_PRELOADS = 3;

const sheets = new Map();
/** The part of a stylesheet (a file in dist/) that `html` can use. */
function usedCss(file, html) {
  if (!sheets.has(file)) sheets.set(file, pageCss(readFileSync(join(DIST, file), "utf8")));
  return sheets.get(file).for(html);
}

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function documentOf(page, body) {
  const { head } = page;
  const theme = parts.get(page.theme);
  const stageStyles = page.kind === "home" || page.kind === "components" ? [...theme.styles, ...sampleStyles] : theme.styles;
  const demos = page.kind === "category" ? page.demos.slice(0, CATEGORY_PRELOADS) : page.demos;
  // A page that opens with a preview needs the list of example files first (demos/example-files.ts).
  const opensWithPreview = demos.length > 0 || page.path.endsWith("/blocks");
  const keys = [page.module, ...(opensWithPreview ? ["src/demos/example-files.ts"] : []), ...demos.map((file) => `src/demos/${file}`)];
  const preload = new Set([...keys.flatMap((key) => [...filesOf(key)]), ...theme.modules].filter((file) => !onEveryPage.has(file)));
  const styles = new Set([...keys.flatMap((key) => [...stylesOf(key)]), ...stageStyles].filter((file) => !stylesOnEveryPage.has(file)));
  const tags = [
    head.canonical ? `<link rel="canonical" href="${escape(head.canonical)}" />` : `<meta name="robots" content="noindex" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Kiln" />`,
    `<meta property="og:title" content="${escape(head.title)}" />`,
    `<meta property="og:description" content="${escape(head.description)}" />`,
    ...(head.canonical ? [`<meta property="og:url" content="${escape(head.canonical)}" />`] : []),
    `<meta property="og:image" content="${escape(head.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...[...preload].map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
  ];
  // The page's own styles after the site's, so a theme's stage rules come later in the cascade, as when they load by script.
  const files = [...siteStyles.map((match) => match[2]), ...styles];
  const stylesheets = files.map((file) => `<link rel="stylesheet" crossorigin href="/${file}" />`).join("\n    ");
  const paint = `<style>${files.map((file) => usedCss(file, template + body)).join("")}</style>`;
  const replaced = template
    .replace(/(<link rel="icon"[^>]*>)/, (icon) => `${icon}\n    ${paint}`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escape(head.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escape(head.description)}" />`)
    .replace("</head>", `  ${tags.join("\n    ")}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root" data-path="${escape(page.path)}">${body}</div>\n    ${stylesheets}`);
  if (!replaced.includes(`data-path="${escape(page.path)}"`) || !replaced.includes(`<title>${escape(head.title)}</title>`) || !siteStyles.length || !replaced.includes(paint))
    throw new Error("build: index.html no longer has the <title>, description, icon link, stylesheet and <div id=\"root\"></div> the pages are written into.");
  return replaced;
}

/** Where a page's file goes: dist/index.html for "/", dist/charts/line-chart.html for "/charts/line-chart". */
const fileFor = (path) => (path === "/" ? "index.html" : `${path.slice(1)}.html`);

const exampleFiles = readdirSync(join(ROOT, "src/demos"), { recursive: true })
  .map((file) => String(file).replaceAll("\\", "/"))
  .filter((file) => file.split("/").length === 3 && file.endsWith(".tsx"));
const pages = server.pages(exampleFiles);
const sizes = new Map();
const failures = [];
/**
 * The one script React writes into a page's HTML: it holds a form's submission until the page is live, for a form whose
 * `action` is a function. The policy below allows it by its hash; any other would be blocked, so it fails the build.
 */
const reactForms = new Set();
let next = 0;
// A few at a time: rendering waits on examples' modules as they load.
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < pages.length) {
      const page = pages[next++];
      try {
        const body = await server.render(page.path);
        for (const [, script] of body.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
          if (!script.startsWith('addEventListener("submit",')) throw new Error(`its HTML has an inline script, which the site's policy blocks: ${script.slice(0, 120)}`);
          reactForms.add(script);
        }
        const html = documentOf(page, body);
        const file = join(DIST, fileFor(page.path));
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html);
        sizes.set(page.path, html.length);
      } catch (error) {
        failures.push(`${page.path}: ${error?.stack ?? error}`);
      }
    }
  }),
);
if (failures.length) {
  console.error(`build: ${failures.length} pages failed to render:\n${failures.slice(0, 10).join("\n\n")}`);
  process.exit(1);
}
const largest = [...sizes].sort((a, b) => b[1] - a[1])[0];
log(`${pages.length} pages written, the largest ${largest[0]} at ${Math.round(largest[1] / 1024)} KB`);

/* 4. For the host and for machines ------------------------------------------------------------------------------ */

const SITE = server.SITE;
const sha256 = (text) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;
const inlineScripts = [...template.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
// The Panelo previews are documents of their own in a sandboxed frame (src/originals/panelo.tsx), which inherit this
// policy: their one inline script is the bundle, allowed by its hash.
const paneloBundle = join(ROOT, "src/originals/panelo/bundle/app.js");
const framed = existsSync(paneloBundle) ? [readFileSync(paneloBundle, "utf8")] : [];
const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...inlineScripts, ...reactForms, ...framed].map(sha256).join(" ")}`,
  // React writes style attributes into the HTML, and components set inline styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");
// Rules run in the order of their patterns, and a header two rules set is joined with a comma: HTML keeps the host's
// own Cache-Control (public, max-age=0, must-revalidate, with an ETag), only hashed files get a year. "! Name" takes a
// broader rule's header off: those are for documents, and on every script and style they add up on a slow phone.
writeFileSync(
  join(DIST, "_headers"),
  `# Written by scripts/build.mjs. Cloudflare's static assets read it (https://developers.cloudflare.com/workers/static-assets/headers/).
/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()
  X-Frame-Options: SAMEORIGIN
  Cross-Origin-Opener-Policy: same-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable
  ! Content-Security-Policy
  ! Strict-Transport-Security
  ! Referrer-Policy
  ! Permissions-Policy
  ! X-Frame-Options
  ! Cross-Origin-Opener-Policy

/catalog/*
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *
`,
);

// Components that were renamed or merged (packages/kiln/renamed.json): their old pages, in every theme, and their
// catalog pages lead to the new ones.
const renamed = JSON.parse(readFileSync(join(PACKAGE, "renamed.json"), "utf8"));
const redirects = renamed.flatMap(({ from, to }) => {
  const [toCategory, toSlug] = to.split("/");
  const fromSlug = from.split("/")[1];
  return server.THEME_IDS.flatMap((theme) => {
    const root = theme === server.BASE_THEME ? "" : `/${theme}`;
    return [`${root}/${from} ${root}/${to} 301`, `/catalog/${theme}/${fromSlug}.md /catalog/${theme}/${toSlug}.md 301`].filter(() => toCategory && toSlug);
  });
});
// Retired token themes used the same category, component and catalog paths as Porcelain.
for (const id of retiredThemes.filter((name) => !server.THEME_IDS.includes(name))) {
  redirects.push(
    `/${id} /sdk 301`,
    `/${id}/ /sdk 301`,
    `/${id}/:category /:category 301`,
    `/${id}/:category/:slug /:category/:slug 301`,
    `/catalog/${id}/:file /catalog/${server.BASE_THEME}/:file 301`,
  );
}
writeFileSync(join(DIST, "_redirects"), `# Written by scripts/build.mjs for renamed components and retired themes.\n${redirects.join("\n")}\n`);

const indexed = pages.filter((page) => page.head.canonical);
writeFileSync(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed
    .map((page) => `  <url><loc>${escape(page.head.canonical)}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);
writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

// The catalog, as text an agent can read without installing anything: /llms.txt and /catalog/<theme>/<slug>.md.
cpSync(join(PACKAGE, "llms.txt"), join(DIST, "llms.txt"));
const catalog = JSON.parse(readFileSync(join(PACKAGE, "catalog/catalog.json"), "utf8"));
for (const theme of server.THEME_IDS) {
  const from = join(PACKAGE, "catalog", theme);
  if (existsSync(from)) cpSync(from, join(DIST, "catalog", theme), { recursive: true });
  // Publish direct URLs even for themes that reuse the base theme's Markdown in the SDK.
  const meta = catalog.themes.find((t) => t.id === theme);
  if (!meta?.extends) continue;
  for (const item of catalog.items.filter((i) => i.theme === theme && i.doc !== `catalog/${theme}/${i.slug}.md`)) {
    const page = catalogPage(readFileSync(join(PACKAGE, item.doc), "utf8"), meta, item);
    writeFileSync(join(DIST, "catalog", theme, `${item.slug}.md`), page);
  }
}
log(`headers, ${redirects.length} redirects, a sitemap of ${indexed.length} pages, llms.txt and the catalog written`);

/* 5. Size limits ------------------------------------------------------------------------------------------------ */

/**
 * The most a first visit may download before the page is usable, compressed the way the host sends it: the HTML with the
 * styles it paints with, the scripts it loads and preloads, and its stylesheets. The HTML alone decides how soon a phone
 * shows the page. Raise one only for a reason, and say it in the commit.
 */
const BUDGETS = [
  { name: "the home page", path: "/", html: 38, scripts: 185, styles: 45 },
  { name: "the SDK overview", path: "/sdk", html: 38, scripts: 185, styles: 45 },
  { name: "a component page", path: "/actions/button", html: 22, scripts: 210, styles: 45 },
  { name: "a category page", path: "/charts", html: 70, scripts: 205, styles: 45 },
  { name: "a Liquid Glass component page", path: "/glass/actions/button", html: 25, scripts: 250, styles: 50 },
  { name: "a Liquid Glass category page", path: "/glass/charts", html: 75, scripts: 245, styles: 50 },
];
const br = (file) => brotliCompressSync(readFileSync(file), { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length;
const over = [];
const report = [];
for (const budget of BUDGETS) {
  const file = join(DIST, fileFor(budget.path));
  if (!existsSync(file)) continue;
  const html = readFileSync(file, "utf8");
  const scripts = [...html.matchAll(/<(?:script type="module"[^>]*src|link rel="modulepreload"[^>]*href)="\/([^"]+)"/g)].map((m) => m[1]);
  const styles = [...html.matchAll(/<link rel="stylesheet"[^>]*href="\/([^"]+)"/g)].map((m) => m[1]);
  const kb = (bytes) => Math.round(bytes / 102.4) / 10;
  const measured = {
    html: kb(br(file)),
    scripts: kb([...new Set(scripts)].reduce((sum, path) => sum + br(join(DIST, path)), 0)),
    styles: kb([...new Set(styles)].reduce((sum, path) => sum + br(join(DIST, path)), 0)),
  };
  report.push(`${budget.name}: HTML ${measured.html} KB, scripts ${measured.scripts} KB, styles ${measured.styles} KB`);
  for (const part of ["html", "scripts", "styles"])
    if (measured[part] > budget[part])
      over.push(`${budget.name} (${budget.path}): its ${part} come to ${measured[part]} KB compressed, over the limit of ${budget[part]} KB.`);
}
console.log(report.map((line) => `  ${line}`).join("\n"));
if (over.length) {
  console.error(
    `build: too large for a phone's first visit:\n  ${over.join("\n  ")}\nFind what grew (a new import in the shell or the page, a preview's data), or raise the limit in scripts/build.mjs with a reason.`,
  );
  process.exit(1);
}

log(`done, ${relative(process.cwd(), DIST) || "."} holds ${readdirSync(DIST, { recursive: true }).filter((f) => statSync(join(DIST, String(f))).isFile()).length} files`);
