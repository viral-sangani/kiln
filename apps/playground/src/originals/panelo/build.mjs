// Rebuilds bundle/ from Panelo UI's own free source (Base UI edition, MIT), for the playground's comparisons.
//
//   node build.mjs <paneloui checkout at e619cf0> <folder with the packages installed>
//
// The packages, installed outside this repo with `npm install --ignore-scripts`:
//   react@19.2.4 react-dom@19.2.4 @base-ui/react@1.9.0 @keyline-icons/react@2.9.0 lucide-react@1.73.0 clsx@2.1.1
//   tailwind-merge@3.7.0 class-variance-authority@0.7.1 @radix-ui/react-slot@1.5.0 tailwindcss@4.3.5
//   @tailwindcss/cli@4.3.5
//   esbuild@0.28.2 @fontsource-variable/geist@5.3.1 @fontsource-variable/geist-mono@5.3.1 @fontsource/newsreader@5.3.1
//
// The checkout is only read. None of its scripts or configs run.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT = "e619cf03231e4724dc8212070c1ad5dcd76cd4be";
const [source, deps] = process.argv.slice(2).map((p) => resolve(p));
if (!source || !deps) throw new Error("usage: node build.mjs <paneloui checkout> <packages folder>");
const head = execFileSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (head !== COMMIT) throw new Error(`The checkout is at ${head}, not ${COMMIT}`);

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "bundle");
const stage = mkdtempSync(join(deps, "stage-"));
cpSync(join(source, "components/panelo"), join(stage, "components/panelo"), { recursive: true });
cpSync(join(source, "styles"), join(stage, "styles"), { recursive: true });

const read = (file) => readFileSync(join(stage, file), "utf8");
const write = (file, text) => writeFileSync(join(stage, file), text);
/** Replace what must be there: a miss means the upstream file is not the one this script was written for. */
function patch(file, pattern, replacement) {
  const before = read(file);
  const after = before.replace(pattern, () => replacement);
  if (after === before) throw new Error(`${file}: nothing matched ${pattern}`);
  write(file, after);
}

const BLOCKS = "components/panelo/blocks";

// 1. Other companies' logos, and Panelo's own mark, become lettered tiles.
const monogram = (name, letter) => `export function ${name}({ className, ...props }: any) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className={className} {...props}>
            <rect x="2" y="2" width="20" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <text x="12" y="16.2" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">${letter}</text>
        </svg>
    )
}
`;

{
  const file = `${BLOCKS}/login-pages/one/brand-icons.tsx`;
  const own = read(file).match(/export function PixelMark[\s\S]*?\n}\n/)?.[0];
  if (!own) throw new Error(`${file}: no PixelMark`);
  const names = ["Google", "Apple", "Microsoft", "Edge", "Chrome", "Outlook", "Messenger", "Yahoo", "LinkedIn", "Android"];
  write(file, own + names.map((n) => monogram(`${n}Icon`, n[0])).join(""));
}
{
  const file = `${BLOCKS}/login-pages/two/brand-icons.tsx`;
  const own = read(file).match(/export function AcmeMark[\s\S]*?\n}\n/)?.[0];
  if (!own) throw new Error(`${file}: no AcmeMark`);
  write(file, own + monogram("GoogleIcon", "G") + monogram("GitHubIcon", "G"));
}
patch(`${BLOCKS}/dashboard-pages/sixteen/parts.tsx`, /export function GitHubMark[\s\S]*?\n}\n/, monogram("GitHubMark", "G"));
patch(`${BLOCKS}/dashboard-pages/sixteen/parts.tsx`, /export function SlackMark[\s\S]*?\n}\n/, monogram("SlackMark", "S"));
patch(
  `${BLOCKS}/dashboard-pages/seventeen/parts.tsx`,
  /export function PaneloMark[\s\S]*?\n}\n/,
  `export function PaneloMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className={cn('shrink-0', className)} fill="currentColor">
            <circle cx="12" cy="6" r="4.5" /><circle cx="18" cy="12" r="4.5" /><circle cx="12" cy="18" r="4.5" /><circle cx="6" cy="12" r="4.5" />
        </svg>
    )
}
`,
);
patch(
  `${BLOCKS}/profile-pages/three/parts.tsx`,
  /export function SocialMark[\s\S]*?\n}\n/,
  `export function SocialMark({ id, className }: { id: 'facebook' | 'x' | 'linkedin'; className?: string }) {
    return <Lettered className={className} letter={id[0].toUpperCase()} />
}
function Lettered({ letter, className }: { letter: string; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className={className}>
            <text x="12" y="18" textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">{letter}</text>
        </svg>
    )
}
`,
);
{
  const file = `${BLOCKS}/stats/one/parts.tsx`;
  patch(
    file,
    /const rr = \([\s\S]*$/,
    `export function BrandIcon({ platform, ...props }: SVGProps<SVGSVGElement> & { platform: Platform }) {
  const colour = useContext(BrandColors);
  const tint = { youtube: "#c2410c", instagram: "#a21caf", facebook: "#1d4ed8", x: "currentColor" }[platform];
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="none" stroke={colour ? tint : "currentColor"} strokeWidth="1.8" />
      <text x="12" y="16.2" textAnchor="middle" fontSize="12" fontWeight="700" fill={colour ? tint : "currentColor"}>{platform[0].toUpperCase()}</text>
    </svg>
  );
}
`,
  );
}
{
  const file = `${BLOCKS}/stats/two/parts.tsx`;
  patch(file, /const GLYPHS[\s\S]*?\n};\n/, "");
  patch(
    file,
    /export function Glyph\([\s\S]*?\n}\n/,
    `export function Glyph({ name, ...props }: SVGProps<SVGSVGElement> & { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <text x="12" y="16.2" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">{name.slice(0, 1).toUpperCase()}</text>
    </svg>
  );
}
`,
  );
}
// The case studies' artwork drew clients' sites and logos. A plain page drawing stands in.
write(
  `${BLOCKS}/profile-pages/one/art.tsx`,
  `import { cn } from '@/components/panelo/lib/utils'
import type { CaseStudy } from './data'

export function BrandMark({ id, className }: { id: CaseStudy['id']; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className={cn(className)}>
            <rect x="2" y="2" width="20" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <text x="12" y="16.2" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">{id[0].toUpperCase()}</text>
        </svg>
    )
}

export const TINT: Record<CaseStudy['id'], string> = {
    dropbox: 'oklch(0.8 0.055 258)',
    framer: 'oklch(0.77 0.095 312)',
    square: 'oklch(0.77 0 0)',
    linear: 'oklch(0.45 0.05 278)',
    vercel: 'oklch(0.7 0.02 250)',
}

export function SiteArt({ id }: { id: CaseStudy['id'] }) {
    return (
        <div className="flex size-full flex-col gap-2 bg-white p-3">
            <span className="h-2 w-1/4 rounded-full bg-black/20" />
            <span className="mt-2 h-4 w-3/4 rounded bg-black/70" />
            <span className="h-4 w-1/2 rounded bg-black/70" />
            <span className="mt-auto h-20 rounded" style={{ background: TINT[id] }} />
        </div>
    )
}
`,
);

// 2. Upstream photos show real people and other companies' branding, with no stated source: draw stand-ins.
const walk = (dir) =>
  readdirSync(join(stage, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(join(stage, path)).isDirectory() ? walk(path) : [path];
  });
for (const file of walk("components/panelo").filter((f) => /\.tsx?$/.test(f))) {
  const before = read(file);
  const after = before.replace(/(["'`])\/(avatars|carousel)\/([^"'`]*?)\.webp\1/g, (_, __, kind, name) => `__art("${kind}", \`${name}\`)`);
  if (after !== before) write(file, after);
}

// 3. The stylesheet, without Transitions.dev's snippet (its own paid licence) and without the site's Pro sources.
patch("styles/globals.css", /\/\* Transitions\.dev[\s\S]*?(?=\/\* Rolling-counter)/, "");
patch("styles/globals.css", /@import "tailwindcss";[\s\S]*?(?=@import "\.\/theme\.css";)/, '@import "tailwindcss" source(none);\n@source "../components/panelo";\n@source "../entry.tsx";\n');
if (/t-stagger|Transitions\.dev/i.test(read("styles/globals.css"))) throw new Error("Transitions.dev styles are still there");

// 4. The pages, keyed by the Kiln slug each one was ported to.
const PAGES = {
  "dispatch-board": "dashboard-pages/thirteen",
  "week-dashboard": "dashboard-pages/sixteen",
  "company-record": "dashboard-pages/seventeen",
  "planner-calendar": "calendars/one",
  "appointment-calendar": "calendars/two",
  "social-overview": "stats/one",
  "social-dashboard": "stats/two",
  "records-table": "tables/two",
  "task-table": "tables/one",
  "resource-sidebar": "sidebars/one",
  "workspace-sidebar": "sidebars/two",
  "workforce-showcase": "elements/one",
  "workforce-command": "elements/two",
  "appearance-settings": "settings/one",
  "designer-profile": "profile-pages/one",
  "contact-record": "profile-pages/three",
  "sign-in": "login-pages/one",
  "painted-login": "login-pages/three",
  "sign-up": "login-pages/two",
};
const CHARTS = {
  "pixel-chart": ["sales-chart", "SalesTrendPanel"],
  "revenue-card": ["revenue-chart", "RevenueChart"],
  "trends-card": ["trends-chart", "TrendsChart"],
  "balance-card": ["balance-chart", "BalanceChart"],
  "hour-heatmap": ["activity-heatmap", "ActivityHeatmap"],
  "contribution-chart": ["contribution-chart", "ContributionChart"],
  "link-graph": ["link-graph", "LinkGraph"],
  "pie-chart": ["pie-chart", "PieChart"],
};
write(
  "entry.tsx",
  [
    'import { createRoot } from "react-dom/client";',
    ...Object.values(PAGES).map((path, i) => `import P${i} from "@/components/panelo/blocks/${path}";`),
    ...Object.values(CHARTS).map(([file, name], i) => `import { ${name} as C${i} } from "@/components/panelo/blocks/charts/${file}";`),
    `const pages: Record<string, any> = {${Object.keys(PAGES).map((slug, i) => `"${slug}": P${i}`).join(", ")}};`,
    `const charts: Record<string, any> = {${Object.keys(CHARTS).map((slug, i) => `"${slug}": C${i}`).join(", ")}};`,
    // The frame's own <html> and <body> classes (../panelo.tsx), upstream's from app/layout.tsx, for Tailwind to see.
    "// h-full antialiased flex min-h-full flex-col font-sans",
    // The same wrapper as upstream's app/preview/[slug]/page.tsx.
    `const slug = document.documentElement.dataset.slug!;
const Page = pages[slug];
const Chart = charts[slug];
createRoot(document.getElementById("root")!).render(
  <div data-panelo className="bg-background text-foreground">
    {Chart ? (
      <div className="flex min-h-svh justify-center p-6 sm:p-10 sm:pt-[12vh]">
        <div className="w-full max-w-4xl"><Chart /></div>
      </div>
    ) : <Page />}
  </div>,
);`,
  ].join("\n"),
);

/** Runs before the page, inside the sandboxed frame. */
const prelude = () => {
  // An opaque-origin frame has no storage; keep what a page writes for as long as the frame lives.
  for (const name of ["localStorage", "sessionStorage"]) {
    const data = new Map();
    Object.defineProperty(window, name, {
      configurable: true,
      value: {
        getItem: (k) => data.get(String(k)) ?? null,
        setItem: (k, v) => void data.set(String(k), String(v)),
        removeItem: (k) => void data.delete(String(k)),
        clear: () => data.clear(),
        key: (i) => [...data.keys()][i] ?? null,
        get length() {
          return data.size;
        },
      },
    });
  }
  // The demo links point nowhere. Following one would load the playground inside its own preview.
  addEventListener("click", (e) => {
    const link = e.target instanceof Element && e.target.closest("a[href]");
    if (link && !link.hasAttribute("download") && !/^(blob|data):/.test(link.getAttribute("href"))) e.preventDefault();
  });
  addEventListener("submit", (e) => e.preventDefault());
  addEventListener("message", (e) => {
    if (e.source === parent && typeof e.data?.paneloDark === "boolean") document.documentElement.classList.toggle("dark", e.data.paneloDark);
  });
  // Drawn stand-ins for upstream's photos.
  window.__art = (kind, name) => {
    let hash = 0;
    for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
    const hue = hash % 360;
    const body =
      kind === "avatars"
        ? `<rect width="128" height="128" fill="hsl(${hue} 42% 74%)"/><circle cx="64" cy="50" r="24" fill="hsl(${hue} 40% 30%)"/><path d="M20 128c0-30 20-46 44-46s44 16 44 46z" fill="hsl(${hue} 40% 30%)"/>`
        : `<rect width="480" height="360" fill="hsl(${hue} 45% 74%)"/><circle cx="${90 + (hash % 280)}" cy="96" r="44" fill="hsl(${(hue + 40) % 360} 75% 90%)"/><path d="M0 260 130 150 260 265 350 190 480 280V360H0Z" fill="hsl(${(hue + 190) % 360} 30% 42%)"/><path d="M0 310 170 235 320 320 480 250V360H0Z" fill="hsl(${(hue + 210) % 360} 35% 26%)"/>`;
    const box = kind === "avatars" ? "0 0 128 128" : "0 0 480 360";
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="xMidYMid slice">${body}</svg>`);
  };
};

const fromDeps = createRequire(join(deps, "package.json"));
const esbuild = fromDeps("esbuild");
const file = (base) => ["", ".tsx", ".ts", "/index.tsx", "/index.ts"].map((e) => base + e).find((p) => existsSync(p) && statSync(p).isFile());
const result = await esbuild.build({
  entryPoints: [join(stage, "entry.tsx")],
  bundle: true,
  format: "iife",
  minify: true,
  write: false,
  metafile: true,
  target: "es2022",
  jsx: "automatic",
  nodePaths: [join(deps, "node_modules")],
  absWorkingDir: stage,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
  plugins: [
    {
      name: "panelo",
      setup(build) {
        build.onResolve({ filter: /^@\// }, (a) => ({ path: file(join(stage, a.path.slice(2))) }));
        // The Base UI edition: each UI SDK part is its adapter in components/panelo/base. No UI SDK is bundled.
        build.onResolve({ filter: /^@ui-sdk\// }, (a) => {
          const path = file(join(stage, "components/panelo/base", a.path.split("/").pop()));
          return path ? { path } : { errors: [{ text: `${a.path} has no Base UI adapter` }] };
        });
        build.onResolve({ filter: /^next\/font\/google$/ }, () => ({ path: "font", namespace: "stub" }));
        build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: 'export const Newsreader = () => ({ className: "panelo-serif" });' }));
      },
    },
  ],
});

// 5. Styles, with the fonts inside them: the frame has no network.
const tailwind = join(deps, "node_modules/@tailwindcss/cli/dist/index.mjs");
execFileSync(process.execPath, [tailwind, "-i", "styles/globals.css", "-o", "compiled.css", "--minify"], { cwd: stage, stdio: "inherit" });
const face = (family, path, weight) =>
  `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(join(deps, "node_modules", path)).toString("base64")}) format('woff2')}`;
const css = [
  face("Panelo Geist", "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", "100 900"),
  face("Panelo Geist Mono", "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", "100 900"),
  face("Panelo Newsreader", "@fontsource/newsreader/files/newsreader-latin-400-normal.woff2", "400"),
  ":root{--font-geist:'Panelo Geist';--font-geist-mono:'Panelo Geist Mono'}.panelo-serif{font-family:'Panelo Newsreader',ui-serif,Georgia,serif}",
  read("compiled.css"),
].join("\n");

// Every licence the two built files carry.
const packages = new Set(
  Object.keys(result.metafile.inputs).flatMap((path) => path.match(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1] ?? []),
);
for (const name of ["tailwindcss", "@fontsource-variable/geist", "@fontsource-variable/geist-mono", "@fontsource/newsreader"]) packages.add(name);
// The npm package ships no licence file: this is the one in github.com/keyline-icons/keyline-icons.
const MISSING = {
  "@keyline-icons/react": `MIT License

Copyright (c) 2026 Keyline Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
};
const notices = [...packages].sort().map((name) => {
  const dir = join(deps, "node_modules", name);
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const licence = readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
  const text = licence ? readFileSync(join(dir, licence), "utf8") : MISSING[name];
  if (!text) throw new Error(`${name}: no licence text to ship`);
  return `## ${name} ${pkg.version} (${pkg.license})\n\n${text.trim()}`;
});
const licences = [`Panelo UI (https://github.com/raycanvas-ai/paneloui), commit ${COMMIT}\n\n${readFileSync(join(source, "LICENSE"), "utf8").trim()}`, ...notices].join("\n\n") + "\n";
// The licences head the script too: a built playground carries the script, not the files beside it.
const js = `/*\n${licences.replaceAll("*/", "* /")}*/\n(${prelude})();\n${result.outputFiles[0].text}`;
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "LICENSES.txt"), licences);
// The other two are written into a <script> or <style> element.
writeFileSync(join(out, "app.js"), js.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"));
writeFileSync(join(out, "app.css"), css.replace(/<\/style/gi, "<\\/style"));

rmSync(stage, { recursive: true, force: true });
console.log(`app.js ${js.length} bytes, app.css ${css.length} bytes, ${packages.size} packages`);
