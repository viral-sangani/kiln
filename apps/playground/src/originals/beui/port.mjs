#!/usr/bin/env node
/*
 * Re-vendors beUI's own free previews (MIT, https://github.com/starc007/ui-components) into ./upstream, so the
 * playground can show each Kiln component next to the beUI original it was ported from or overlaps with.
 *
 *   git clone https://github.com/starc007/ui-components <dir> && git -C <dir> checkout 76c1804
 *   node apps/playground/src/originals/beui/port.mjs --from <dir>
 *
 * Only reads the checkout: nothing in it is installed, built or run. For each slug in MAP it copies the upstream
 * preview file and everything it imports from the repository, and changes only what the playground needs:
 *   - "@/..." imports become relative paths;
 *   - packages the playground does not have point at ./shims (see each shim for what it keeps and drops);
 *   - overlays that portal into document.body portal into a beUI-scoped root (./shims/portal.ts) instead;
 *   - each file gains a header naming its upstream path, the commit, the MIT notice, and `@ts-nocheck`, because it
 *     is upstream code written against other package versions, kept as it was.
 * Classes stay exactly as upstream wrote them. The playground's Tailwind does not scan src/originals, so this script
 * compiles them itself with beUI's own theme (upstream src/styles/globals.css) into ./styles.generated.css, with
 * every rule nested under `.beui-scope` and the theme variables set on that element rather than :root, so nothing
 * reaches Kiln's pages. beUI's `dark:` variant follows a `beui-dark` class on the preview, not the page's `.dark`.
 * Then it writes ./manifest.ts, which ../beui.tsx turns into the previews.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT = "76c1804";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "upstream");

/*
 * Kiln slug -> beUI preview key (the key in upstream components/previews/index.tsx). The first group was ported
 * from beUI (each Kiln file's header names the upstream file); "overlap" entries are beUI free items that do the
 * same job as a Kiln component Kiln took from elsewhere. Each picks the variant closest to Kiln's demo.
 */
export const MAP = {
  accordion: "motion/bouncy-accordion",
  "action-bar": "blocks/expandable-action-bar",
  "action-button": "motion/button-stateful",
  "action-swap": "motion/action-swap",
  "activity-heatmap": "charts/heat-calendar",
  "add-to-cart": "micro-interactions/add-to-cart",
  "agent-activity": "agents/agent-activity-mixed",
  "ai-sidebar": "agents/ai-sidebar",
  "arc-picker": "motion/arc-picker",
  "arrow-button": "motion/expanding-arrow-button",
  "aspect-ratio": "motion/aspect-ratio",
  "attachment-upload": "blocks/attachment-upload",
  "back-to-top": "micro-interactions/back-to-top",
  badge: "motion/animated-badge",
  "bar-chart": "charts/bar-chart",
  "bloom-menu": "blocks/bloom-menu",
  "bookmark-button": "micro-interactions/bookmark-button",
  bookshelf: "motion/bookshelf",
  "bounce-nav": "motion/bounce-sidebar",
  bracket: "blocks/knockout-bracket",
  "bump-chart": "charts/bump-chart",
  button: "motion/button-base",
  card: "motion/card",
  "card-dealer": "blocks/card-dealer",
  "card-folder": "blocks/card-folder",
  carousel: "motion/cylinder-carousel", // its slides are Paper Shaders (see ./shims/paper-shaders.tsx)
  "chromatic-text": "motion/chromatic-text-reveal",
  citations: "agents/citations",
  "clap-button": "micro-interactions/clap-button",
  "click-burst": "micro-interactions/click-burst",
  collapsible: "motion/collapsible",
  "color-picker": "motion/color-picker",
  "color-swatches": "motion/color-selector",
  "command-palette": "blocks/command-palette",
  "composition-chart": "charts/composition-chart",
  "confirm-button": "micro-interactions/delete-button",
  "context-menu": "motion/context-menu",
  "context-meter": "agents/context-meter",
  "date-range-picker": "motion/date-range-picker",
  dock: "motion/dock",
  "download-button": "micro-interactions/download-button",
  "dropdown-menu": "motion/dropdown-menu",
  "dynamic-island": "blocks/dynamic-island",
  "expandable-control": "motion/expandable-control",
  "expandable-tabs": "blocks/expandable-tabs",
  "feedback-widget": "blocks/feedback-widget",
  "file-diff": "agents/file-diff",
  "follow-button": "micro-interactions/follow-button",
  "funnel-chart": "charts/funnel-chart",
  "hold-to-confirm": "motion/hold-action-button",
  "hover-highlight": "motion/shared-layout-bg",
  "image-compare": "motion/before-after-slider",
  "image-generation": "agents/image-generation",
  lightbox: "motion/morphing-lightbox",
  "like-button": "micro-interactions/like-button",
  "line-chart": "charts/line-chart",
  "lock-toggle": "micro-interactions/lock-toggle",
  magnetic: "motion/button-magnetic",
  marquee: "motion/marquee",
  masonry: "blocks/infinite-masonry",
  message: "agents/message-bubble",
  "message-list": "agents/message-scroller",
  "message-status": "micro-interactions/message-status",
  "metallic-button": "motion/button-metallic",
  "morph-dialog": "motion/morphing-modal",
  "morph-popover": "motion/popover-morph",
  "morph-select": "motion/select-morph",
  "morphing-search": "blocks/morphing-search",
  "morphing-tabs": "blocks/morphing-tabs",
  "multi-select": "motion/multi-select",
  "mute-toggle": "micro-interactions/mute-toggle",
  "not-found": "blocks/not-found-glitch",
  "notification-stack": "blocks/notification-stack",
  "overflow-actions": "blocks/overflow-actions",
  parallax: "motion/parallax",
  "password-input": "micro-interactions/password-reveal",
  "pin-button": "micro-interactions/pin-button",
  poll: "micro-interactions/poll-vote",
  "preview-rail": "motion/preview-rail",
  "project-folder": "blocks/project-folder",
  "prompt-input": "agents/prompt-input",
  "pull-to-refresh": "motion/pull-to-refresh",
  "qr-code": "motion/qr-code",
  "reaction-picker": "micro-interactions/reaction-picker",
  reasoning: "agents/reasoning-text",
  "refresh-button": "micro-interactions/refresh-button",
  "resend-button": "micro-interactions/resend-button",
  "rolling-number": "motion/digit-swap",
  "ruler-slider": "motion/range-slider-ruler",
  "sankey-chart": "charts/sankey-chart",
  "scroll-progress": "motion/scroll-progress",
  "scroll-reveal": "motion/scroll-reveal",
  "scroll-to-button": "motion/scroll-to",
  "seat-map": "blocks/flight-seat-map",
  select: "motion/select",
  "send-button": "micro-interactions/send-button",
  "share-button": "micro-interactions/share-button",
  sidebar: "motion/animated-sidebar",
  "sign-up-card": "blocks/signup-form",
  "slide-to-confirm": "motion/slide-action-button",
  slider: "motion/range-slider",
  "slot-text": "motion/text-cascade",
  sparkline: "charts/sparkline",
  spinner: "motion/loader",
  "status-bar": "charts/status-bar",
  "status-icon": "micro-interactions/status-icon",
  "streaming-response": "agents/streaming-response",
  "swipe-actions": "blocks/swipeable-list",
  "swipe-deck": "blocks/swipe-deck",
  "task-check": "micro-interactions/task-check",
  "text-morph": "micro-interactions/text-morph",
  "text-reveal": "motion/text-reveal",
  "text-scramble": "motion/text-scramble",
  "text-shimmer": "motion/text-shimmer",
  "theme-toggle": "motion/theme-toggle",
  "tilt-card": "motion/tilt-card",
  "timeline-scrubber": "motion/timeline",
  "todo-list": "agents/todo-list",
  "tool-call": "agents/tool-result-terminal",
  treemap: "charts/treemap",
  "upvote-button": "micro-interactions/upvote-button",
  "voice-note": "agents/voice-note",
  "voice-orb": "agents/voice-orb",
  "wave-reveal": "motion/wave-reveal",
  "wheel-picker": "motion/wheel-picker",
  // overlap: Kiln took these from another library; beUI's free tier has the same component.
  "alert-banner": "motion/alert",
  "approval-request": "agents/tool-approval",
  "avatar-stack": "motion/avatar-group",
  "bell-button": "micro-interactions/notification-bell",
  "bottom-sheet": "motion/bottom-sheet",
  breadcrumbs: "motion/breadcrumb",
  "chat-panel": "agents/chat-app",
  checkbox: "motion/checkbox",
  "code-block": "agents/code-block",
  combobox: "motion/combobox",
  confetti: "micro-interactions/confetti",
  "contribution-chart": "charts/heat-calendar",
  "copy-button": "micro-interactions/copy-button",
  "data-table": "motion/table",
  "donut-chart": "charts/donut-chart",
  drawer: "motion/drawer",
  "file-dropzone": "blocks/file-upload",
  input: "motion/input",
  "otp-input": "blocks/otp-input",
  pagination: "motion/pagination",
  popover: "motion/popover",
  "radio-group": "motion/radio",
  rating: "micro-interactions/star-rating",
  reactions: "micro-interactions/reaction-picker",
  "sign-up": "blocks/signup-form",
  "sortable-list": "motion/sortable-stack",
  switch: "motion/switch",
  tabs: "motion/tabs",
  toast: "motion/animated-toast-stack",
  tooltip: "motion/tooltip",
  "tree-view": "motion/file-tree",
  // Kiln's Shader background is an original; beUI's draws with Paper Shaders (see ./shims/paper-shaders.tsx).
  "shader-background": "motion/shader-background",
};

/* Matching Kiln demos whose beUI preview needs a package the playground does not have and cannot stand in for: none. */
export const LEFT_OUT = {};

/* Bare imports -> shim file in ./shims (without extension). */
const SHIMS = {
  clsx: "clsx",
  "tailwind-merge": "tailwind-merge",
  "@tanstack/react-virtual": "react-virtual",
  shiki: "shiki",
  lenis: "lenis",
  "lenis/react": "lenis",
  "next-themes": "next-themes",
  "@paper-design/shaders-react": "paper-shaders",
};
/*
 * Bare imports left as they are: each is a dependency in apps/playground/package.json. @floating-ui/dom and uqr are
 * declared at the versions Kiln's own dependencies already resolve to, so the lockfile gains no second copy.
 */
const KEEP = new Set(["react", "react-dom", "react/jsx-runtime", "motion", "motion/react", "lucide-react", "@floating-ui/dom", "uqr"]);

/*
 * Upstream's Tailwind entry (src/styles/globals.css @ 76c1804), cut to what the components use: the theme, the
 * dark variant and the custom utilities. Changes: the dark variant reads `beui-dark`; keyframe names gain a "beui-"
 * prefix, because keyframes are global; preflight, fonts, page and blog styles are left out (the page has its own
 * preflight, and ./frame.css carries the base rules and colour values inside .beui-scope).
 */
const TAILWIND_ENTRY = String.raw`
@import "tailwindcss/theme.css" theme(static);
@import "tailwindcss/utilities.css";

@custom-variant dark (&:where(.beui-dark, .beui-dark *));

@theme inline {
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.55, 0, 1, 0.45);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);

  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-neon: var(--neon);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --font-sans: var(--font-ui), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-code), ui-monospace, monospace;
  --font-display: var(--font-head), var(--font-ui), ui-sans-serif, system-ui, sans-serif;
}

@theme {
  --background-image-brand-bg: var(--gradient-bg);
  --animate-marquee: beui-marquee 30s linear infinite;
  --animate-marquee-vertical: beui-marquee-vertical 30s linear infinite;
  --animate-shine-sweep: beui-shine-sweep 5s var(--ease-in-out) infinite;
  --animate-shimmer: beui-shimmer 2.5s linear infinite;
  --animate-action-send: beui-action-send 520ms var(--ease-out) both;
  --animate-action-copy: beui-action-copy 520ms var(--ease-out) both;
  --animate-action-download: beui-action-download 540ms var(--ease-out) both;
  --animate-action-archive: beui-action-archive 520ms var(--ease-out) both;
  --animate-action-bell: beui-action-bell 680ms var(--ease-out) both;
  --animate-action-settings: beui-action-settings 720ms var(--ease-out) both;

  @keyframes beui-marquee { from { transform: translateX(0); } to { transform: translateX(calc(-100% - var(--gap, 1rem))); } }
  @keyframes beui-marquee-vertical { from { transform: translateY(0); } to { transform: translateY(calc(-100% - var(--gap, 1rem))); } }
  @keyframes beui-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  @keyframes beui-shine-sweep { 0% { transform: translateX(-100%) skewX(-12deg); } 24%, 100% { transform: translateX(200%) skewX(-12deg); } }
  @keyframes beui-action-send { 0%, 100% { transform: translate(0, 0); } 45% { transform: translate(2px, -2px); } }
  @keyframes beui-action-copy { 0%, 100% { transform: translate(0, 0); } 40% { transform: translate(1.5px, -1.5px); } 70% { transform: translate(-1px, 1px); } }
  @keyframes beui-action-download { 0%, 100% { transform: translateY(0); } 42% { transform: translateY(2.5px); } }
  @keyframes beui-action-archive { 0%, 100% { transform: scale(1); } 45% { transform: scale(0.9); } }
  @keyframes beui-action-bell { 0%, 100% { transform: rotate(0deg); } 18% { transform: rotate(14deg); } 36% { transform: rotate(-12deg); } 54% { transform: rotate(8deg); } 72% { transform: rotate(-5deg); } }
  @keyframes beui-action-settings { 0% { transform: rotate(0deg); } 100% { transform: rotate(90deg); } }
}

@utility text-balance { text-wrap: balance; }
@utility text-pretty { text-wrap: pretty; }
@utility grid-noise {
  background-image:
    linear-gradient(to right, color-mix(in oklch, var(--foreground) 6%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklch, var(--foreground) 6%, transparent) 1px, transparent 1px);
  background-size: 32px 32px;
}
@utility scrollbar-hide { scrollbar-width: none; &::-webkit-scrollbar { display: none; } }
@utility mask-radial-fade { mask-image: radial-gradient(ellipse at center, black 40%, transparent 75%); }
@utility mask-b-fade { mask-image: linear-gradient(to bottom, black 60%, transparent); }
@utility glass {
  background: var(--glass-bg);
  backdrop-filter: blur(20px) saturate(160%);
  border: 1px solid var(--glass-border);
  box-shadow: 0 1px 0 0 rgb(255 255 255 / 0.06) inset, 0 24px 60px -24px rgb(0 0 0 / 0.45);
}
@utility glass-strong { background: var(--glass-strong-bg); backdrop-filter: blur(16px); }
@utility glass-thin { background: var(--glass-thin-bg); backdrop-filter: blur(12px); border: 1px solid var(--glass-border); }
@utility press { transition: transform 120ms var(--ease-out); &:active { transform: scale(0.97); } }
`;

/* Splits CSS into top-level blocks and statements, skipping strings and comments. */
function splitTopLevel(css) {
  const parts = [];
  let depth = 0, start = 0, quote = null;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "\\") i++; // an escaped character in a selector, such as .content-\[\'\'\]
    else if (c === '"' || c === "'") quote = c;
    else if (c === "/" && css[i + 1] === "*") i = css.indexOf("*/", i + 2) + 1;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      parts.push(css.slice(start, i + 1).trim());
      start = i + 1;
    } else if (c === ";" && depth === 0) {
      parts.push(css.slice(start, i + 1).trim());
      start = i + 1;
    }
  }
  if (css.slice(start).trim()) parts.push(css.slice(start).trim());
  // A comment before a rule (Tailwind's licence line) is dropped; the banner credits Tailwind instead.
  return parts.map((part) => part.replace(/^(?:\/\*[\s\S]*?\*\/\s*)+/, "")).filter(Boolean);
}

/* Unwraps @layer blocks, keeps @property and @keyframes global, and nests everything else under .beui-scope. */
function scope(css) {
  const global = [], scoped = [];
  const visit = (text) => {
    for (const part of splitTopLevel(text)) {
      if (/^@layer\s[^{]*;$/.test(part)) continue;
      const layer = part.match(/^@layer\s[^{]*\{([\s\S]*)\}$/);
      if (layer) visit(layer[1]);
      else if (/^@(property|keyframes|-webkit-keyframes)\b/.test(part)) global.push(part);
      else scoped.push(part.replace(/^:root,\s*:host\s*\{/, "& {"));
    }
  };
  visit(css);
  return `${global.join("\n")}\n.beui-scope {\n${scoped.join("\n")}\n}\n`;
}

async function buildCss() {
  const { createRequire } = await import("node:module");
  const fromVite = createRequire(createRequire(import.meta.url).resolve("@tailwindcss/vite"));
  const { compile, optimize } = fromVite("@tailwindcss/node");
  const { Scanner } = fromVite("@tailwindcss/oxide");
  const candidates = new Scanner({ sources: [{ base: OUT, pattern: "**/*", negated: false }] }).scan();
  const compiler = await compile(TAILWIND_ENTRY, { base: HERE, onDependency: () => {} });
  const built = optimize(compiler.build(candidates), { minify: false }).code;
  const banner =
    `/* Generated by port.mjs: beUI @ ${COMMIT} (MIT, Copyright (c) 2026 Saurabh Chauhan), compiled with Tailwind CSS\n` +
    ` * v4 (MIT License, https://tailwindcss.com) from beUI's theme. Every rule is nested under .beui-scope. Do not edit by hand. */\n`;
  fs.writeFileSync(path.join(HERE, "styles.generated.css"), banner + scope(built));
  return candidates.length;
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
}

async function main() {
  const from = arg("--from");
  if (!from) throw new Error("usage: port.mjs --from <ui-components checkout at " + COMMIT + ">");
  const R = path.resolve(from);
  const head = execFileSync("git", ["-C", R, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  if (!head.startsWith(COMMIT)) throw new Error(`checkout is at ${head}, expected ${COMMIT}`);

  const index = fs.readFileSync(path.join(R, "components/previews/index.tsx"), "utf8");
  const previews = {};
  for (const m of index.matchAll(/"([^"]+)": dynamic\(\(\) =>\s*import\("([^"]+)"\)\.then\(\s*\(m\) => m\.(\w+),?\s*\)/g)) {
    previews[m[1]] = { file: m[2], exp: m[3] };
  }

  const exts = ["", ".tsx", ".ts", "/index.tsx", "/index.ts"];
  const resolveLocal = (fromFile, spec) => {
    let base;
    if (spec.startsWith("@/")) base = path.join(R, spec.slice(2));
    else if (spec.startsWith(".")) base = path.resolve(path.dirname(fromFile), spec);
    else return null;
    for (const e of exts) {
      const p = base + e;
      if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
    }
    throw new Error(`unresolved ${spec} in ${path.relative(R, fromFile)}`);
  };
  const IMPORT = /(^(?:import|export)\s[^;]*?from\s+|import\(\s*|^import\s+)(["'])([^"']+)\2/gm;

  const files = new Set();
  const entries = {};
  for (const [slug, key] of Object.entries(MAP)) {
    const p = previews[key];
    if (!p) throw new Error(`no upstream preview "${key}" for ${slug}`);
    const entry = resolveLocal(path.join(R, "components/previews/index.tsx"), p.file);
    entries[slug] = { key, exp: p.exp, file: path.relative(R, entry) };
    const stack = [entry];
    while (stack.length) {
      const f = stack.pop();
      if (files.has(f)) continue;
      files.add(f);
      for (const m of fs.readFileSync(f, "utf8").matchAll(IMPORT)) {
        const spec = m[3];
        const local = resolveLocal(f, spec);
        if (local) stack.push(local);
        else if (!SHIMS[spec] && !KEEP.has(spec)) throw new Error(`no shim for "${spec}" in ${path.relative(R, f)}`);
      }
    }
  }

  fs.rmSync(OUT, { recursive: true, force: true });
  const counts = { files: 0, portals: 0, shims: 0 };
  for (const f of [...files].sort()) {
    const rel = path.relative(R, f);
    const target = path.join(OUT, rel);
    const relTo = (absTarget) => {
      let r = path.relative(path.dirname(target), absTarget).replace(/\\/g, "/").replace(/\.(tsx|ts)$/, "").replace(/\/index$/, "");
      return r.startsWith(".") ? r : `./${r}`;
    };
    let src = fs.readFileSync(f, "utf8");
    src = src.replace(IMPORT, (all, lead, q, spec) => {
      const local = resolveLocal(f, spec);
      if (local) return `${lead}${q}${relTo(path.join(OUT, path.relative(R, local)))}${q}`;
      if (SHIMS[spec]) {
        counts.shims++;
        return `${lead}${q}${relTo(path.join(HERE, "shims", SHIMS[spec]))}${q}`;
      }
      return all;
    });
    if (src.includes("createPortal")) {
      const before = src;
      src = src
        .replace(/^(\s*)document\.body(,?)\s*$/gm, "$1beuiPortalRoot()$2")
        .replace(/createPortal\(([\w.]+), document\.body\)/g, "createPortal($1, beuiPortalRoot())")
        .replace(/\?\? document\.body\)/g, "?? beuiPortalRoot())");
      if (src !== before) {
        counts.portals++;
        src = src.replace(/^(import[^;]*from\s+["']react-dom["'];?)$/m, `$1\nimport { beuiPortalRoot } from "${relTo(path.join(HERE, "shims", "portal"))}";`);
        if (!src.includes("import { beuiPortalRoot }")) throw new Error(`could not add the portal import to ${rel}`);
      }
    }
    const header =
      `// @ts-nocheck\n` +
      `/*\n * From beUI (https://github.com/starc007/ui-components), ${rel} @ ${COMMIT}.\n` +
      ` * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).\n` +
      ` * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and\n` +
      ` * portal roots rewritten; markup, classes and behaviour otherwise unchanged.\n */\n`;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, header + src);
    counts.files++;
  }

  const lines = Object.entries(entries)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([slug, e]) => {
      const spec = "./upstream/" + e.file.replace(/\.(tsx|ts)$/, "");
      return `  ${JSON.stringify(slug)}: { key: ${JSON.stringify(e.key)}, load: () => import(${JSON.stringify(spec)}).then((m) => m.${e.exp}) },`;
    });
  const manifest =
    `// Generated by port.mjs from beUI @ ${COMMIT}. Do not edit by hand: change MAP in port.mjs and run it again.\n` +
    `import type { ComponentType } from "react";\n\n` +
    `export interface BeuiEntry {\n  /** The preview's key on beui.dev (components/previews/index.tsx upstream). */\n  key: string;\n  load: () => Promise<ComponentType>;\n}\n\n` +
    `/** Kiln slug -> beUI's own preview of the matching free component. */\n` +
    `export const manifest: Record<string, BeuiEntry> = {\n${lines.join("\n")}\n};\n\n` +
    `/** Matching Kiln demos with no beUI preview here, and why. */\n` +
    `export const leftOut: Record<string, string> = ${JSON.stringify(LEFT_OUT, null, 2)};\n`;
  fs.writeFileSync(path.join(HERE, "manifest.ts"), manifest);
  fs.copyFileSync(path.join(R, "LICENSE"), path.join(HERE, "LICENSE-beui.txt"));
  const classes = await buildCss();
  console.log(`beUI @ ${COMMIT}: ${Object.keys(entries).length} previews, ${counts.files} files; rewrote ${counts.portals} portal files, ${counts.shims} package imports; compiled ${classes} candidates.`);
}

await main();
