#!/usr/bin/env node
/**
 * Port the MIT-licensed UI Stacks free components into Kiln, as the Porcelain theme
 * (packages/kiln/src/themes/porcelain/components).
 *
 *   git clone https://github.com/nazmijavier/uistacks ../uistacks
 *   node scripts/port-uistacks.mjs --from ../uistacks --out ../uistacks-ported
 *
 * Kiln's components have been edited by hand since they were ported, so by default this writes nothing into the kit:
 * give it an empty folder with --out, and compare what upstream changed with Kiln's copy. --overwrite writes over the
 * kit's own components, and throws those edits away.
 *
 * Only `components/**` from that repository is read; it holds the free set, which is MIT licensed.
 * UI Stacks Pro components, blocks and templates are not in that repository and must never be fed to
 * this script.
 *
 * What the port changes, file by file:
 *   1. Adds an attribution header (the MIT notice itself lives in THIRD_PARTY_NOTICES.md).
 *   2. Renames every design token to Kiln's names: raw CSS variables become --kiln-*, theme utilities
 *      such as text-fg become text-ink, and arbitrary values such as ring-[var(--select)] become
 *      theme utilities (ring-signal).
 *   3. Maps hard-coded radii and font sizes onto Kiln's radius and type tokens.
 *   4. Replaces the per-file reduced-motion hook with the shared one, and inline springs with
 *      Kiln's motion tokens.
 *   5. Applies a short list of per-file edits (listed in OVERRIDES): hard-coded colours, sample text or
 *      defaults that name UI Stacks or its demo products, and a few bug and accessibility fixes. Each fix is
 *      explained where it is listed, and named in the file's header (NOTES). Code folded in from another MIT
 *      library is an OVERRIDES entry too, and the header credits it in an "Also from" line (ALSO_FROM).
 * It then writes the barrel file and docs/port-report.md, and fails if any old token or upstream name survives
 * outside the attribution header.
 *
 * A component that also folds in another MIT library's work names it in its header (ALSO_FROM); that work arrives
 * through OVERRIDES like any other edit.
 *
 * Components Kiln has since rewritten are listed in REWRITTEN. The port skips them: it neither regenerates nor deletes
 * them, keeps their line in the barrel, and lists them in the report with the reason.
 *
 * Components Kiln has folded into another are listed in REMOVED. The port skips them too, so they don't come back.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const THEME = "porcelain";
const KIT = join(ROOT, `packages/kiln/src/themes/${THEME}/components`);

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const fromArg = option("--from");
const outArg = option("--out");
if (!fromArg || (!outArg && !args.includes("--overwrite"))) {
  console.error("Usage: node scripts/port-uistacks.mjs --from <a uistacks checkout> --out <an empty folder>");
  if (fromArg) console.error("Kiln's components have been edited by hand since they were ported. --overwrite instead of --out writes over them, and loses those edits.");
  process.exit(1);
}
const OUT = outArg ? resolve(outArg) : KIT;
if (outArg && existsSync(OUT) && readdirSync(OUT).length) {
  console.error(`${OUT} is not empty.`);
  process.exit(1);
}
const REPORT = outArg ? join(OUT, "port-report.md") : join(ROOT, "docs/port-report.md");
const FROM = resolve(fromArg);
const SRC = join(FROM, "components");
const license = readFileSync(join(FROM, "LICENSE"), "utf8");
if (!/^MIT License/.test(license)) throw new Error("Upstream LICENSE is not MIT; refusing to port.");
let commit = "unknown";
try {
  commit = execFileSync("git", ["-C", FROM, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
} catch {}

/* ------------------------------------------------------------------------------------------------ */
/* Token maps: upstream name -> Kiln name                                                           */
/* ------------------------------------------------------------------------------------------------ */

/** Colour roles. Upstream raw var --X becomes --kiln-Y, and theme utility *-X becomes *-Y. */
const COLOR = {
  bg: "page",
  canvas: "backdrop",
  fg: "ink",
  "fg-muted": "ink-muted",
  "fg-subtle": "ink-faint",
  surface: "panel",
  raised: "float",
  subtle: "inset",
  muted: "tint",
  track: "rail",
  "track-strong": "rail-strong",
  border: "line",
  "border-soft": "line-soft",
  edge: "line-faint",
  success: "positive",
  "success-soft": "positive-wash",
  "success-text": "positive-ink",
  warning: "caution",
  "warning-soft": "caution-wash",
  "warning-text": "caution-ink",
  danger: "critical",
  "danger-soft": "critical-wash",
  "danger-text": "critical-ink",
  "danger-solid": "critical-solid",
  select: "signal",
  "select-soft": "signal-wash",
  "select-text": "signal-ink",
  inverse: "contrast",
  "inverse-fg": "on-contrast",
  "series-1": "viz-1",
  "series-3": "viz-2",
  "series-4": "viz-3",
  feature: "spotlight",
  "on-feature": "on-spotlight",
  scrim: "scrim",
};

/** Non-colour raw vars. */
const OTHER_VARS = {
  "shadow-card": "shadow-resting",
  "shadow-overlay": "shadow-floating",
  "shadow-control": "shadow-control",
  "shadow-hairline": "shadow-hairline",
  "shadow-btn-secondary": "shadow-button",
  "shadow-btn-primary": "shadow-button-primary",
  "grad-primary": "button-primary-fill",
};

/** Kiln shadow tokens that have a shadow-* theme utility. */
const SHADOW_UTILITIES = new Set(["shadow-resting", "shadow-floating", "shadow-control", "shadow-hairline", "shadow-button", "shadow-button-primary"]);

/** Kiln colour names that exist as --color-* theme keys (so bg-[var(--kiln-x)] can become bg-x). */
const KILN_COLORS = new Set([...Object.values(COLOR), "viz-4", "viz-5", "ai", "ai-wash", "ai-ink", "code-keyword", "code-string"]);

/** Utility prefixes that take a colour. */
const COLOR_PREFIXES = [
  "bg", "text", "border", "border-t", "border-b", "border-l", "border-r", "border-x", "border-y", "border-s", "border-e",
  "ring", "ring-offset", "inset-ring", "outline", "fill", "stroke", "from", "via", "to", "divide", "placeholder", "caret",
  "accent", "decoration", "shadow", "inset-shadow",
];

const RADIUS = { 2: "micro", 4: "mini", 6: "key", 8: "chip", 10: "control-xs", 12: "control-sm", 14: "control", 16: "menu", 18: "nested", 20: "panel", 24: "panel-lg" };
const FONT_PX = { 11: "micro", 12: "caption", 13: "label", 14: "body", 15: "body-lg", 16: "lead", 18: "title-sm", 20: "title", 24: "heading", 28: "display-sm", 32: "display", 36: "display-lg" };
/** Tailwind's named sizes carry a line height; keep it with the /n modifier when the line sets no leading. */
const FONT_NAMED = { xs: ["caption", 4], sm: ["body", 5], base: ["lead", 6] };
const SPRINGS = { "420/34": "glide", "520/34": "snap", "600/18": "wobble" };

/** Upstream files Kiln has rewritten, with why, one line each. Their Kiln copies are maintained by hand and keep an
 * attribution header that says "Based on UI Stacks" (so the cleanup below, which matches "Ported from UI Stacks",
 * would pass them by anyway). */
const REWRITTEN = {
  "overlays/tooltip.tsx":
    "rebuilt on Floating UI in a layer that mounts where useLayerHost says, so a parent's overflow or stacking context can't clip it and it works inside a modal dialog; the tip follows the side it lands on.",
  "data-display/rolling-number.tsx":
    "beUI's and Arc's number effects folded in: a digit roll on the reels Slot text uses (core/text-effects), a count-up the first time it scrolls into view, and masked digits that roll in when revealed.",
  "charts/compare-bars.tsx":
    "the charts' shared props (`categories`, `labels` for its own words, `locale`), native props and a ref, and a tooltip a finger keeps.",
  "charts/ring-stats.tsx": "the charts' shared props (`labels`, `locale`), native props and a ref.",
  "feedback/alert-banner.tsx":
    "native props and a ref on the root; logical padding for right-to-left pages.",
  "feedback/date-chip.tsx":
    "every word in `labels` with the locale's plural rules; logical padding.",
  "feedback/empty-state.tsx":
    "native props on the root; text-start for right-to-left pages.",
  "feedback/progress.tsx":
    "the percent formats in `locale`, and fills grow from the start edge in right-to-left pages.",
  "feedback/skeleton.tsx":
    "logical margins for right-to-left pages.",
  "marketing/announcement-pill.tsx":
    "native props and a ref on the root, words in `labels`, a mirrored arrow in right-to-left pages.",
  "marketing/changelog-entry.tsx":
    "native props on the root; the tags and Read more in one `labels` object.",
  "marketing/copy-prompt-box.tsx":
    "native props on the root; every word in `labels`.",
  "marketing/cta-banner.tsx":
    "native props on the root; a mirrored arrow and text-end in right-to-left pages; neutral sample text.",
  "marketing/feature-tabs.tsx":
    "native props and composed handlers on the root; arrow keys and the progress bar follow the writing direction.",
  "marketing/newsletter-signup.tsx":
    "rebuilt on core/signup.ts: posts as a real form to a URL or a React action, shows the server's error, resets, and says when it is done; every word in `labels`; no default sample text.",
  "marketing/stats-band.tsx":
    "Metric strip folded in as variant=\"strip\", with change lines; `locale`; native props and a ref.",
  "marketing/sticky-signup.tsx":
    "rebuilt on core/signup.ts like Newsletter signup; no fake success without a handler.",
  "marketing/testimonial-wall.tsx":
    "native props, a ref and composed handlers on the root; words in `labels`.",
  "marketing/waitlist-form.tsx":
    "rebuilt on core/signup.ts like Newsletter signup; no made-up count, names or share link by default.",
};

/** Components Kiln folded into another one: the port leaves them out, and packages/kiln/renamed.json points to the new one. */
const REMOVED = {
  "marketing/metric-strip.tsx": 'folded into Stats band as variant="strip".',
  "charts/grouped-bar.tsx": "folded into Bar chart, which draws side-by-side bars by default.",
  "charts/donut-chart.tsx": 'folded into Pie chart, as `variant="donut"`.',
};

/** Per-file edits: colours that are not tokens upstream, upstream names in sample text, and fixes. Each `from` must
 * be found; every occurrence is replaced. */
const OVERRIDES = {
  // With `portal`, the panel mounts in the open modal dialog that holds the trigger (src/core/layer.ts): a modal
  // dialog makes the rest of the page inert, so a panel in document.body would be unclickable and behind it.
  "overlays/popover.tsx": [
    ['import { springs } from "../../../../core/motion.js";', 'import { springs } from "../../../../core/motion.js";\nimport { layerHost } from "../../../../core/layer.js";'],
    ["createPortal(node, document.body)", "createPortal(node, layerHost(wrap.current).root ?? document.body)"],
    ["trigger inside `.dark` keeps the panel dark. */", "trigger inside `.dark` keeps the panel dark. In an open modal dialog it mounts in that dialog, so it stays clickable. */"],
    // With `portal` the panel is placed from the viewport, so the trigger's wrapper needn't make a box: it is
    // display: contents, and a trigger in a grid cell or positioned absolutely (a calendar event) keeps its layout.
    [
      "In an open modal dialog it mounts in that dialog, so it stays clickable. */",
      "In an open modal dialog it mounts in that dialog, so it stays clickable.\n   *  The trigger's wrapper takes no box then, so a trigger in a grid cell or positioned absolutely keeps its layout. */",
    ],
    [
      '    <div ref={wrap} onBlur={onBlur} onClick={toggle} onKeyDown={portal ? onTab : undefined} className="relative inline-flex">',
      '    // With `portal` the wrapper takes no box (display: contents): the panel is placed from the viewport, and the\n    // trigger keeps its own place in a grid or an absolute layout. Inline, the panel is placed in the wrapper.\n    <div ref={wrap} onBlur={onBlur} onClick={toggle} onKeyDown={portal ? onTab : undefined} className={portal ? "contents" : "relative inline-flex"}>',
    ],
    // `padding`: list-like content cancelled the fixed 16 px with negative margins. "sm" is the 6 px inset of
    // Porcelain's menus (DropdownMenu, Select), and "none" leaves it to the content.
    [
      'export type PopoverAlign = "start" | "center" | "end";',
      'export type PopoverAlign = "start" | "center" | "end";\n/** Space around the body: "md" is 16 px; "sm" is 6 px, the inset of Porcelain\'s menus; "none" leaves it to the content. */\nexport type PopoverPadding = "md" | "sm" | "none";',
    ],
    [
      "  width?: number;\n",
      '  width?: number;\n  /** Space around the body: "md" (16 px) for text and forms, "sm" (6 px, the inset of Porcelain\'s menus) for a list of\n   *  rows such as snooze times, or "none" for content that brings its own, e.g. a full-bleed image. */\n  padding?: PopoverPadding;\n  /** Place the panel against this element instead of the trigger, e.g. the table row whose menu button opens it. The\n   *  trigger still opens and closes it and gets focus back; placement, flip, shift and the arrow follow the anchor. */\n  anchor?: RefObject<Element | null>;\n',
    ],
    ["  width = 320,\n", '  width = 320,\n  padding = "md",\n  anchor,\n'],
    [
      "const EDGE = 8; // kept free at the viewport edge\n",
      'const EDGE = 8; // kept free at the viewport edge\n/** The body\'s padding, alone and under a title. */\nconst BODY: Record<PopoverPadding, readonly [string, string]> = {\n  md: ["p-4", "px-4 pb-4 pt-3"],\n  sm: ["p-1.5", "px-1.5 pb-1.5 pt-3"],\n  none: ["", ""],\n};\n',
    ],
    ['<div className={title || description ? "px-4 pb-4 pt-3" : "p-4"}>', "<div className={BODY[padding][title || description ? 1 : 0]}>"],
    // `anchor`: the panel is placed against another element (like Radix's Popover.Anchor); the trigger still owns it.
    [
      "  // Preferred side unless only the other has room, aligned to the trigger and shifted to stay\n  // on screen; the arrow keeps pointing at the trigger's centre.",
      "  // Preferred side unless only the other has room, aligned to the trigger (or `anchor`) and shifted to stay\n  // on screen; the arrow keeps pointing at its centre.",
    ],
    ["    const t0 = w?.firstElementChild;", "    const t0 = anchor?.current ?? w?.firstElementChild;"],
    ["  }, [placement, align, avoidCollisions, portal]);", "  }, [placement, align, avoidCollisions, portal, anchor]);"],
    // Reduced motion: the panel leaves at once, as Kiln's rule asks (the exit took 0.12 s even then).
    ["  const from = reduce ?", "  // With reduced motion it only fades in, and it leaves at once.\n  const from = reduce ?"],
    ["exit={{ ...from, transition: { duration: 0.12 } }}", "exit={{ ...from, transition: reduce ? { duration: 0 } : { duration: 0.12 } }}"],
  ],
  "actions/button.tsx": [
    ['round: "rounded-menu"', 'round: "rounded-control-lg"'],
    [
      "keeps the white label at AA in light (5.2:1) and dark, where --kiln-critical is lighter (5.5:1).",
      "keeps the white label at AA with Kiln's tokens: 5.7:1 in Light, 5.2:1 in Dark (scripts/check-contrast.mjs).",
    ],
    // As in icon-button: a caller's absolute, fixed or sticky replaces the button's own `relative`.
    [
      "const spring = springs.glide;\n",
      "const spring = springs.glide;\n// A caller's absolute, fixed or sticky (in `className`) replaces the button's own `relative`.\nconst POSITIONED = /(?:^|\\s)(?:absolute|fixed|sticky)(?=\\s|$)/;\n",
    ],
    ["className={`relative isolate inline-flex", 'className={`${POSITIONED.test(className) ? "" : "relative "}isolate inline-flex'],
    // `ripple`, from beUI's Button (components/motion/button/base.tsx @ 76c1804): a ripple from the press point, off by
    // default and skipped under reduced motion. The ripples live in src/core/buttons.tsx (useRipples).
    [
      "import { springs } from \"../../../../core/motion.js\";\n",
      "import { easings, springs } from \"../../../../core/motion.js\";\nimport { useRipples } from \"../../../../core/buttons.js\";\n",
    ],
    [
      "  /** Keys after the label, e.g. [\"⌘\", \"↵\"]. */\n  shortcut?: string[];\n}",
      "  /** Keys after the label, e.g. [\"⌘\", \"↵\"]. */\n  shortcut?: string[];\n  /** A soft ripple spreads from where the pointer pressed. Off by default; skipped under reduced motion. */\n  ripple?: boolean;\n}",
    ],
    [
      "  shortcut,\n  type = \"button\",",
      "  shortcut,\n  ripple = false,\n  type = \"button\",",
    ],
    [
      "  onClick,\n  children,\n  className = \"\",\n  ...rest\n}: ButtonProps) {\n  const reduce = useReduceMotion();\n",
      "  onClick,\n  onPointerDown,\n  children,\n  className = \"\",\n  ...rest\n}: ButtonProps) {\n  const reduce = useReduceMotion();\n  const [ripples, spawnRipple, dropRipple] = useRipples(ripple && !reduce);\n",
    ],
    [
      "      onClick={(e) => {\n        if (loading) return e.preventDefault();\n        onClick?.(e);\n      }}\n",
      "      onClick={(e) => {\n        if (loading) return e.preventDefault();\n        onClick?.(e);\n      }}\n      onPointerDown={(e) => {\n        spawnRipple(e);\n        onPointerDown?.(e);\n      }}\n",
    ],
    [
      "    >\n      {leadingIcon && (",
      "    >\n      {ripples.length > 0 && (\n        <span aria-hidden className=\"pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]\">\n          {ripples.map((r) => (\n            <motion.span\n              key={r.id}\n              className=\"absolute rounded-full bg-current\"\n              style={{ left: r.x, top: r.y, width: r.size, height: r.size, x: \"-50%\", y: \"-50%\" }}\n              initial={{ scale: 0.05, opacity: 0.24 }}\n              animate={{ scale: 1, opacity: 0 }}\n              transition={{ duration: 0.8, ease: easings.out }}\n              onAnimationComplete={() => dropRipple(r.id)}\n            />\n          ))}\n        </span>\n      )}\n      {leadingIcon && (",
    ],
    // A caller's aria-busy (Action button's pending state) is kept: the button's own came after the spread and won.
    ["      aria-busy={loading || undefined}\n", "      aria-busy={loading || rest[\"aria-busy\"] || undefined}\n"],
    ["import type { ComponentProps, ReactNode } from \"react\";\n", "import { isValidElement, type ComponentProps, type ReactNode } from \"react\";\n"],
    ["  const hasLabel = children !== undefined && children !== null && children !== false && children !== \"\";\n", "  // Text for screen readers alone is out of flow: it needs no label box, so it adds no gap beside the icon.\n  const unseen = isValidElement<{ className?: string }>(children) && /(?:^|\\s)sr-only(?=\\s|$)/.test(children.props.className ?? \"\");\n  const hasLabel = !unseen && children !== undefined && children !== null && children !== false && children !== \"\";\n"],
    ["      {(hasLabel || trailingIcon || (shortcut && shortcut.length > 0)) && (\n        <motion.span\n          className=\"inline-flex items-center gap-[inherit]\"\n", "      {hasLabel || trailingIcon || (shortcut && shortcut.length > 0) ? (\n        <motion.span\n          // min-w-0, so a label given `truncate` shortens inside a narrow button instead of spilling out of it.\n          className=\"inline-flex min-w-0 items-center gap-[inherit]\"\n"],
    ["        </motion.span>\n      )}\n      <AnimatePresence>\n        {loading && !leadingIcon && (\n", "        </motion.span>\n      ) : unseen ? (\n        children\n      ) : null}\n      <AnimatePresence>\n        {loading && !leadingIcon && (\n"],
  ],
  // Contrast fix: with Kiln's lighter amber, the Light letter (70% hue into ink) fell to 4.0:1 on its tile. The letter
  // now uses the hue's -ink token in both modes: 4.9:1 or better at any signal hue.
  "data-display/avatar.tsx": [
    [
      `// Dark takes a larger share of the hue and the light -text token, so amber reads as amber instead of olive brown
// (every pair stays above 4.5:1).`,
      `// The letter is the hue's -ink token in both modes, and Dark takes a larger share of the hue in the tile, so amber
// reads as amber. Every pair stays above 4.5:1 at any signal hue (scripts/check-contrast.mjs checks them).`,
    ],
    ['"bg-[color-mix(in_srgb,var(--avatar-hue)_16%,var(--kiln-panel))] text-[color-mix(in_srgb,var(--avatar-hue)_70%,var(--kiln-ink))] dark:bg-[color-mix(in_srgb,var(--avatar-hue)_24%,var(--kiln-panel))] dark:text-[var(--avatar-hue-text)]"', '"bg-[color-mix(in_srgb,var(--avatar-hue)_16%,var(--kiln-panel))] text-[var(--avatar-hue-text)] dark:bg-[color-mix(in_srgb,var(--avatar-hue)_24%,var(--kiln-panel))]"'],
  ],
  "data-display/avatar-stack.tsx": [
    [
      `// The same tile as Avatar: Dark takes a larger share of the hue and the light -text token, so a person looks the same
// in both components and the initial stays readable.`,
      `// The same tile as Avatar (the hue's -ink letter on a tint of the hue), so a person looks the same in both components
// and the initial stays readable.`,
    ],
    ['"bg-[color-mix(in_srgb,var(--avatar-hue)_16%,var(--kiln-panel))] text-[color-mix(in_srgb,var(--avatar-hue)_70%,var(--kiln-ink))] dark:bg-[color-mix(in_srgb,var(--avatar-hue)_24%,var(--kiln-panel))] dark:text-[var(--avatar-hue-text)]"', '"bg-[color-mix(in_srgb,var(--avatar-hue)_16%,var(--kiln-panel))] text-[var(--avatar-hue-text)] dark:bg-[color-mix(in_srgb,var(--avatar-hue)_24%,var(--kiln-panel))]"'],
  ],
  // Folded in from beUI's animated badge (see ALSO_FROM): `statusIcon`, `loading` and `pulse`. Defaults look and behave
  // as before; the lead now rolls when it changes, and a dot that pulses breathes a halo.
  "feedback/badge.tsx": [
    ["built from the UI Stacks tokens", "built from Kiln's tokens"],
    ["import { Zap } from \"lucide-react\";\n", "import { Check, Circle, Info, LoaderCircle, TriangleAlert, X, Zap } from \"lucide-react\";\n"],
    ["  /** Announce label changes to screen readers (for a status that updates, e.g. \"Syncing\" to \"Synced\"). */\n  live?: boolean;\n}\n", "  /** Announce label changes to screen readers (for a status that updates, e.g. \"Syncing\" to \"Synced\"). */\n  live?: boolean;\n  /** The tone's own icon before the label: a circle, info, check, warning, cross or bolt. A new tone rolls it in. */\n  statusIcon?: boolean;\n  /** Work in progress: a spinning loader leads the label, e.g. \"Deploying\". */\n  loading?: boolean;\n  /** The dot or icon breathes a halo, for a status that is live right now, e.g. \"Recording\". */\n  pulse?: boolean;\n}\n"],
    ["export function Badge({ tone = \"neutral\", variant = \"soft\", size = \"md\", dot = false, icon, live = false, children, className = \"\", style, ...rest }: BadgeProps) {\n  const reduce = useReduceMotion();\n  const s = SIZES[size];\n  const lead = icon ?? (tone === \"pro\" ? <Zap fill=\"currentColor\" strokeWidth={1.5} /> : null);\n", "// Each tone's own icon, for `statusIcon`: shape as well as colour says what the badge means.\nconst STATUS_ICONS: Record<BadgeTone, ReactNode> = {\n  neutral: <Circle strokeWidth={2} />,\n  accent: <Info strokeWidth={2} />,\n  success: <Check strokeWidth={2.25} />,\n  warning: <TriangleAlert strokeWidth={2} />,\n  danger: <X strokeWidth={2.25} />,\n  pro: <Zap fill=\"currentColor\" strokeWidth={1.5} />,\n};\n\nexport function Badge({\n  tone = \"neutral\",\n  variant = \"soft\",\n  size = \"md\",\n  dot = false,\n  icon,\n  live = false,\n  statusIcon = false,\n  loading = false,\n  pulse = false,\n  children,\n  className = \"\",\n  style,\n  ...rest\n}: BadgeProps) {\n  const reduce = useReduceMotion();\n  const s = SIZES[size];\n  const lead = loading ? (\n    reduce ? (\n      <LoaderCircle />\n    ) : (\n      <motion.span className=\"grid\" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: \"linear\" }}>\n        <LoaderCircle />\n      </motion.span>\n    )\n  ) : (\n    (icon ?? (statusIcon ? STATUS_ICONS[tone] : tone === \"pro\" ? <Zap fill=\"currentColor\" strokeWidth={1.5} /> : null))\n  );\n  // A new lead (another tone's icon, the loader, a custom icon) rolls in like the label.\n  const leadKey = loading ? \"loading\" : icon ? \"icon\" : statusIcon ? tone : \"lead\";\n  // A halo breathes behind the dot or icon: it never sits under the label, so the label's contrast holds.\n  const halo = pulse && !reduce && (\n    <motion.span\n      aria-hidden\n      className=\"pointer-events-none absolute inset-0 rounded-full bg-current\"\n      initial={{ opacity: 0.3, scale: 0.6 }}\n      animate={{ opacity: [0.3, 0], scale: [0.6, 1.5] }}\n      transition={{ duration: 1.6, repeat: Infinity, ease: \"easeOut\" }}\n    />\n  );\n"],
    ["      {lead ? (\n        <span className={`grid shrink-0 place-items-center ${s.icon}`}>{lead}</span>\n      ) : dot ? (\n", "      {lead ? (\n        <span className={`relative grid shrink-0 place-items-center ${s.icon}`}>\n          {halo}\n          <AnimatePresence initial={false}>\n            <motion.span\n              key={leadKey}\n              className=\"col-start-1 row-start-1 grid place-items-center\"\n              initial={{ opacity: 0, y: reduce ? 0 : 6 }}\n              animate={{ opacity: 1, y: 0 }}\n              exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0 : 0.12 } }}\n              transition={reduce ? { duration: 0 } : spring}\n            >\n              {lead}\n            </motion.span>\n          </AnimatePresence>\n        </span>\n      ) : dot || pulse ? (\n"],
    ["          viewBox=\"0 0 8 8\"\n", "          viewBox=\"0 0 8 8\"\n          overflow=\"visible\"\n"],
    ["          <circle cx={4} cy={4} r={4} fill=\"currentColor\" />\n        </motion.svg>\n", "          <circle cx={4} cy={4} r={4} fill=\"currentColor\" />\n          {pulse && !reduce && (\n            <motion.circle\n              cx={4}\n              cy={4}\n              r={4}\n              fill=\"currentColor\"\n              initial={{ opacity: 0.4, scale: 1 }}\n              animate={{ opacity: [0.4, 0], scale: [1, 2.2] }}\n              transition={{ duration: 1.6, repeat: Infinity, ease: \"easeOut\" }}\n              style={{ transformBox: \"fill-box\", transformOrigin: \"center\" }}\n            />\n          )}\n        </motion.svg>\n"],
  ],
  // Folded in from beUI's status icon (see ALSO_FROM): the sync states, one glyph that morphs between them.
  "feedback/status-icon.tsx": [
    ["import { type ComponentProps } from \"react\";\nimport { AnimatePresence, motion, type Variants } from \"motion/react\";\nimport { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\n", "import { useEffect, useRef, type ComponentProps } from \"react\";\nimport { AnimatePresence, animate, motion, useAnimationFrame, useMotionValue, useMotionValueEvent, type AnimationPlaybackControls, type Variants } from \"motion/react\";\nimport { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\nimport { easings, springs } from \"../../../../core/motion.js\";\n"],
    ["  blocked: \"Blocked\",\n};\n", "  blocked: \"Blocked\",\n};\n\n/** States for work that runs on its own, such as saving, syncing or a build. One icon morphs between them. */\nexport type StatusIconSyncStatus = \"idle\" | \"syncing\" | \"success\" | \"warning\" | \"error\";\n\n/** The sync states in order: idle, syncing, then the three ways it can settle. */\nexport const STATUS_ICON_SYNC_STATUSES: StatusIconSyncStatus[] = [\"idle\", \"syncing\", \"success\", \"warning\", \"error\"];\n\nexport const STATUS_ICON_SYNC_LABELS: Record<StatusIconSyncStatus, string> = {\n  idle: \"Idle\",\n  syncing: \"Syncing\",\n  success: \"Done\",\n  warning: \"Needs attention\",\n  error: \"Failed\",\n};\n"],
    ["  status?: WorkflowStatus;\n", "  /**\n   * A workflow stage, e.g. \"in-review\", or a sync state that morphs: \"syncing\" spins an arc, and \"success\", \"warning\"\n   * or \"error\" closes it into a filled ring whose check, \"!\" or cross draws in; \"idle\" is a faint ring.\n   */\n  status?: WorkflowStatus | StatusIconSyncStatus;\n"],
    ["export function StatusIcon({ status = \"backlog\", size = 16, label, className = \"\", ...rest }: StatusIconProps) {\n  const reduce = useReduceMotion();\n  const g = GRID[size];\n  const name = label === undefined ? `Status: ${STATUS_LABELS[status]}` : label;\n", "// The sync states fill in the -ink status colours, so the marks drawn on them in the surface colour keep AA contrast.\nconst SYNC_TONE: Record<StatusIconSyncStatus, string> = {\n  idle: \"text-ink-faint\",\n  syncing: \"text-ink\",\n  success: \"text-positive-ink\",\n  warning: \"text-caution-ink\",\n  error: \"text-critical-ink\",\n};\n\nconst isSync = (status: WorkflowStatus | StatusIconSyncStatus): status is StatusIconSyncStatus => (STATUS_ICON_SYNC_STATUSES as string[]).includes(status);\n\n// The arc turns like a wheel: syncing spins it up to a steady speed while its length breathes. When the work settles it\n// coasts on with the speed it had and eases to rest as the ring closes, the fill swells in and the mark draws.\nconst SPEED = 420; // degrees per second at full spin\n// An ease-out quad leaves at twice its average speed, so coasting COAST seconds over speed × COAST / 2 degrees hands\n// the wheel's speed on without a jolt.\nconst COAST = 0.42;\nconst ARC_SHORT = 0.16;\nconst ARC_LONG = 0.62;\nconst OUT = { duration: 0.14, ease: easings.out };\n\nfunction SyncGlyph({ status, size, still }: { status: StatusIconSyncStatus; size: StatusIconSize; still: boolean }) {\n  const syncing = status === \"syncing\";\n  const settled = status === \"success\" || status === \"warning\" || status === \"error\";\n  const arc = useRef<SVGGElement>(null);\n  const rotate = useMotionValue(0);\n  const speed = useMotionValue(0);\n  const spinning = useRef(false);\n  const length = useMotionValue(settled ? 1 : ARC_SHORT);\n  const arcOpacity = useMotionValue(syncing || settled ? 1 : 0);\n  const running = useRef<AnimationPlaybackControls[]>([]);\n  const session = useRef(0);\n\n  // A <g> would turn round its own box, which moves as the arc grows; the angle goes in an attribute, round the centre.\n  useMotionValueEvent(rotate, \"change\", (angle) => arc.current?.setAttribute(\"transform\", `rotate(${angle % 360} 12 12)`));\n  useAnimationFrame((_, delta) => {\n    if (spinning.current) rotate.set(rotate.get() + (speed.get() * Math.min(delta, 50)) / 1000);\n  });\n\n  useEffect(() => {\n    const current = ++session.current;\n    for (const controls of running.current) controls.stop();\n    running.current = [];\n    const run = (controls: AnimationPlaybackControls) => running.current.push(controls);\n    const coast = () => {\n      const velocity = spinning.current ? speed.get() : 0;\n      spinning.current = false;\n      speed.set(0);\n      if (velocity > 0) run(animate(rotate, rotate.get() + (velocity * COAST) / 2, { duration: COAST, ease: [0.5, 1, 0.89, 1] }));\n    };\n    if (syncing) {\n      run(animate(arcOpacity, 1, OUT));\n      if (still) {\n        length.set(0.3);\n        return;\n      }\n      // Spin up from whatever speed it has, never from a standing jolt; a closed ring first opens to the short arc.\n      speed.set(spinning.current ? speed.get() : Math.max(0, rotate.getVelocity()));\n      spinning.current = true;\n      run(animate(speed, SPEED, { duration: 0.4, ease: easings.out }));\n      run(\n        animate(length, ARC_SHORT, {\n          duration: 0.3,\n          ease: easings.out,\n          onComplete: () => {\n            if (current === session.current) run(animate(length, [ARC_SHORT, ARC_LONG], { duration: 1.4, ease: easings.inOut, repeat: Infinity, repeatType: \"reverse\" }));\n          },\n        }),\n      );\n    } else if (settled) {\n      run(animate(arcOpacity, 1, OUT));\n      if (still) {\n        length.set(1);\n        return;\n      }\n      coast();\n      run(animate(length, 1, { type: \"spring\", duration: 0.5, bounce: 0, velocity: length.getVelocity() }));\n    } else {\n      run(animate(arcOpacity, 0, OUT));\n      if (!still) coast();\n    }\n    return () => {\n      for (const controls of running.current) controls.stop();\n    };\n  }, [syncing, settled, still, rotate, speed, length, arcOpacity]);\n\n  useEffect(\n    () => () => {\n      spinning.current = false;\n    },\n    [],\n  );\n\n  // A mark draws while its state shows and fades when it leaves; with reduced motion it fades in place.\n  const mark = (shown: boolean) => ({\n    initial: false as const,\n    animate: still ? { opacity: shown ? 1 : 0 } : { pathLength: shown ? 1 : 0, opacity: shown ? 1 : 0 },\n    transition: still ? { duration: shown ? 0.12 : 0 } : shown ? { duration: 0.24, ease: easings.out, delay: 0.18 } : OUT,\n  });\n  const ink = { fill: \"none\", stroke: \"var(--kiln-panel)\", strokeWidth: 2.2, strokeLinecap: \"round\", strokeLinejoin: \"round\" } as const;\n\n  return (\n    <svg width={size} height={size} viewBox=\"0 0 24 24\" overflow=\"visible\" className={`transition-colors duration-200 ${SYNC_TONE[status]}`}>\n      <g ref={arc}>\n        <motion.circle cx={12} cy={12} r={9.5} fill=\"none\" stroke=\"currentColor\" strokeWidth={2} strokeLinecap=\"round\" transform=\"rotate(-90 12 12)\" style={{ pathLength: length, opacity: arcOpacity }} />\n      </g>\n      <motion.circle cx={12} cy={12} r={9.5} fill=\"none\" stroke=\"currentColor\" strokeWidth={2} initial={false} animate={{ opacity: status === \"idle\" ? 0.9 : 0 }} transition={still ? { duration: 0 } : OUT} />\n      <motion.circle\n        cx={12}\n        cy={12}\n        r={10.5}\n        fill=\"currentColor\"\n        initial={false}\n        animate={still ? { opacity: settled ? 1 : 0 } : { opacity: settled ? 1 : 0, scale: settled ? 1 : 0.6 }}\n        transition={still ? { duration: settled ? 0.12 : 0 } : settled ? { ...springs.snap, delay: 0.1 } : OUT}\n        style={{ transformBox: \"fill-box\", transformOrigin: \"center\" }}\n      />\n      <motion.path d=\"M7.8 12.3l2.8 2.8 5.6-5.8\" {...ink} {...mark(status === \"success\")} />\n      <motion.path d=\"M12 7.4v5.2\" {...ink} {...mark(status === \"warning\")} />\n      <motion.path d=\"M12 16.3v.01\" {...ink} strokeWidth={2.6} {...mark(status === \"warning\")} />\n      <motion.path d=\"M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6\" {...ink} {...mark(status === \"error\")} />\n    </svg>\n  );\n}\n\nexport function StatusIcon({ status = \"backlog\", size = 16, label, className = \"\", ...rest }: StatusIconProps) {\n  const reduce = useReduceMotion();\n  const g = GRID[size];\n  const name = label === undefined ? `Status: ${isSync(status) ? STATUS_ICON_SYNC_LABELS[status] : STATUS_LABELS[status]}` : label;\n"],
    ["      {/* No entrance on first paint; a new status turns in and draws its mark (a cross-fade with reduced motion). */}\n      <AnimatePresence initial={false}>\n        <motion.g\n          key={status}\n          variants={reduce ? fade : glyph}\n          initial=\"hidden\"\n          animate=\"shown\"\n          exit=\"gone\"\n          className={TONE[status]}\n          style={{ transformBox: \"fill-box\", transformOrigin: \"center\" }}\n        >\n          <Marks status={status} g={g} still={reduce} />\n        </motion.g>\n      </AnimatePresence>\n", "      {/* No entrance on first paint; a new status turns in and draws its mark (a cross-fade with reduced motion). The sync\n          states share one glyph that morphs from state to state. */}\n      <AnimatePresence initial={false}>\n        {isSync(status) ? (\n          <motion.g key=\"sync\" variants={fade} initial=\"hidden\" animate=\"shown\" exit=\"gone\">\n            <SyncGlyph status={status} size={size} still={reduce} />\n          </motion.g>\n        ) : (\n          <motion.g\n            key={status}\n            variants={reduce ? fade : glyph}\n            initial=\"hidden\"\n            animate=\"shown\"\n            exit=\"gone\"\n            className={TONE[status]}\n            style={{ transformBox: \"fill-box\", transformOrigin: \"center\" }}\n          >\n            <Marks status={status} g={g} still={reduce} />\n          </motion.g>\n        )}\n      </AnimatePresence>\n"],
  ],
  // Accessibility fix: the label and the count ran together in a chip's name ("Open4"). A space text node between them
  // makes it "Open 4"; white space between flex items isn't rendered, so nothing moves.
  // The "+N more" fold from Arc's Chip group (the forms track): `maxVisible`, the fold chip in the arrow-key order,
  // a cascade as it opens, and a frame whose height follows (src/core/forms.tsx).
  "choice/filter-chips.tsx": [
    ["            <span>{o.label}</span>\n            {o.count !== undefined && (", '            <span>{o.label}</span>{" "}\n            {o.count !== undefined && ('],
    [
      "import { springs } from \"../../../../core/motion.js\";\n",
      "import { springs } from \"../../../../core/motion.js\";\nimport { useFollowHeight } from \"../../../../core/forms.js\";\nimport { ActionSwapText } from \"../actions/action-swap.js\";\n",
    ],
    [
      "  locale?: string;\n",
      "  locale?: string;\n  /** Chips shown before the rest fold behind a \"+N more\" chip, e.g. 6. Chips picked before it folds stay in view. */\n  maxVisible?: number;\n  /** The fold chip's text while folded, e.g. (n) => `${n} more tags`. Default \"+N more\". */\n  moreLabel?: (hidden: number) => string;\n  /** The fold chip's text while open, e.g. \"Fewer\". Default \"Show less\". */\n  lessLabel?: string;\n",
    ],
    [
      "const ALL = \"\\u0000all\";\n",
      "const ALL = \"\\u0000all\";\n/** Roving-focus key of the \"+N more\" chip; the NUL keeps it from matching an option value. */\nconst MORE = \"\\u0000more\";\n",
    ],
    [
      "  locale = \"en-US\",\n",
      "  locale = \"en-US\",\n  maxVisible,\n  moreLabel = (hidden) => `+${hidden} more`,\n  lessLabel = \"Show less\",\n",
    ],
    [
      "  const [focusKey, setFocusKey] = useState<string | null>(null);\n",
      "  const [focusKey, setFocusKey] = useState<string | null>(null);\n  // \"+N more\" (Arc's Chip group): the chips past maxVisible fold away; the ones picked when it last folded stay out.\n  const [expanded, setExpanded] = useState(false);\n  const [pinned, setPinned] = useState<string[]>(selected);\n  const foldable = maxVisible !== undefined && options.length > maxVisible;\n  const shown = !foldable || expanded ? options : options.filter((o, i) => i < maxVisible || pinned.includes(o.value) || on.has(o.value));\n  const hidden = options.length - shown.length;\n  const showMore = foldable && (expanded || hidden > 0);\n  const frame = useRef<HTMLDivElement>(null);\n  const content = useRef<HTMLDivElement>(null);\n  useFollowHeight(frame, content, `${expanded}|${selected.join(\",\")}`, reduce);\n",
    ],
    [
      "    ...options.map((o) => ({ ...o, key: o.value })),\n",
      "    ...shown.map((o) => ({ ...o, key: o.value })),\n",
    ],
    [
      "  const enabled = items.filter((o) => !o.disabled && !disabled);\n",
      "  const enabled = [...items, ...(showMore ? [{ value: MORE, key: MORE, label: \"\" }] : [])].filter((o) => !o.disabled && !disabled);\n",
    ],
    [
      "    // a radio group selects as focus moves\n",
      "    // a radio group selects as focus moves (the fold chip only takes focus)\n    if (next === MORE) return;\n",
    ],
    [
      "\n  return (\n    <div\n",
      "  const toggleMore = () => {\n    if (expanded) setPinned(selected);\n    setExpanded(!expanded);\n  };\n\n  const group = (\n    <div\n      ref={content}\n",
    ],
    [
      "      {items.map((o) => {\n        const active = isOn(o.key);\n        const off = disabled || o.disabled;\n        return (\n          <motion.button\n            key={o.key}\n            ref={(el) => {\n              if (el) chips.current.set(o.key, el);\n              else chips.current.delete(o.key);\n",
      "      <AnimatePresence initial={false} mode=\"popLayout\">\n        {items.map((o) => {\n          const active = isOn(o.key);\n          const off = disabled || o.disabled;\n          // Chips the fold chip reveals grow in one after another, in reading order.\n          const order = options.findIndex((x) => x.value === o.key) - (maxVisible ?? 0);\n          return (\n            <motion.button\n              key={o.key}\n              initial={pop}\n              animate={{ opacity: 1, scale: 1, transition: reduce ? spring : { ...spring, delay: expanded && order >= 0 ? Math.min(order * 0.03, 0.3) : 0 } }}\n              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}\n              ref={(el) => {\n                if (el) chips.current.set(o.key, el);\n                else chips.current.delete(o.key);\n              }}\n              type=\"button\"\n              layout={reduce ? false : \"position\"}\n              transition={spring}\n              role={multiple ? undefined : \"radio\"}\n              aria-pressed={multiple ? active : undefined}\n              aria-checked={multiple ? undefined : active}\n              disabled={off}\n              tabIndex={o.key === tabKey ? 0 : -1}\n              whileTap={reduce || off ? undefined : { scale: 0.96 }}\n              onFocus={() => setFocusKey(o.key)}\n              onKeyDown={(e) => onKeyDown(e, o.key)}\n              onClick={() => toggle(o.key)}\n              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-150 disabled:cursor-not-allowed ${s.chip} ${s.text} ${s.icon} ${\n                active\n                  ? \"bg-signal-wash text-signal-ink shadow-[inset_0_0_0_1px_var(--kiln-signal)]\"\n                  : `bg-panel text-ink shadow-[inset_0_0_0_1px_var(--kiln-line)] ${off ? \"opacity-50\" : \"hover:bg-inset\"}`\n              } ${ring}`}\n            >\n              {/* multi select: a check draws in on the chip; the row reflows around it */}\n              <AnimatePresence initial={false}>\n                {multiple && active && o.key !== ALL && (\n                  <motion.span\n                    key=\"check\"\n                    initial={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}\n                    animate={{ opacity: 1, width: s.check, marginRight: 0 }}\n                    exit={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}\n                    transition={spring}\n                    className=\"flex shrink-0\"\n                  >\n                    <Check size={s.check} reduce={reduce} />\n                  </motion.span>\n                )}\n              </AnimatePresence>\n              {o.icon && <span className={`flex shrink-0 ${active ? \"\" : \"text-ink-muted\"}`}>{o.icon}</span>}\n              <span>{o.label}</span>{\" \"}\n              {o.count !== undefined && (\n                <span className={`tabular-nums ${s.count} ${active ? \"text-signal-ink/70\" : \"text-ink-faint\"}`}>{o.count.toLocaleString(locale)}</span>\n              )}\n            </motion.button>\n          );\n        })}\n        {showMore && (\n          <motion.button\n            key={MORE}\n            ref={(el) => {\n              if (el) chips.current.set(MORE, el);\n              else chips.current.delete(MORE);\n",
    ],
    [
      "            role={multiple ? undefined : \"radio\"}\n            aria-pressed={multiple ? active : undefined}\n            aria-checked={multiple ? undefined : active}\n            disabled={off}\n            tabIndex={o.key === tabKey ? 0 : -1}\n            whileTap={reduce || off ? undefined : { scale: 0.96 }}\n            onFocus={() => setFocusKey(o.key)}\n            onKeyDown={(e) => onKeyDown(e, o.key)}\n            onClick={() => toggle(o.key)}\n            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-150 disabled:cursor-not-allowed ${s.chip} ${s.text} ${s.icon} ${\n              active\n                ? \"bg-signal-wash text-signal-ink shadow-[inset_0_0_0_1px_var(--kiln-signal)]\"\n                : `bg-panel text-ink shadow-[inset_0_0_0_1px_var(--kiln-line)] ${off ? \"opacity-50\" : \"hover:bg-inset\"}`\n            } ${ring}`}\n          >\n            {/* multi select: a check draws in on the chip; the row reflows around it */}\n            <AnimatePresence initial={false}>\n              {multiple && active && o.key !== ALL && (\n                <motion.span\n                  key=\"check\"\n                  initial={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}\n                  animate={{ opacity: 1, width: s.check, marginRight: 0 }}\n                  exit={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}\n                  transition={spring}\n                  className=\"flex shrink-0\"\n                >\n                  <Check size={s.check} reduce={reduce} />\n                </motion.span>\n              )}\n            </AnimatePresence>\n            {o.icon && <span className={`flex shrink-0 ${active ? \"\" : \"text-ink-muted\"}`}>{o.icon}</span>}\n            <span>{o.label}</span>{\" \"}\n            {o.count !== undefined && (\n              <span className={`tabular-nums ${s.count} ${active ? \"text-signal-ink/70\" : \"text-ink-faint\"}`}>{o.count.toLocaleString(locale)}</span>\n            )}\n          </motion.button>\n        );\n      })}\n",
      "            aria-expanded={expanded}\n            disabled={disabled}\n            tabIndex={MORE === tabKey ? 0 : -1}\n            whileTap={reduce || disabled ? undefined : { scale: 0.96 }}\n            onFocus={() => setFocusKey(MORE)}\n            onKeyDown={(e) => onKeyDown(e, MORE)}\n            onClick={toggleMore}\n            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-inset font-medium tabular-nums text-ink-muted shadow-[inset_0_0_0_1px_var(--kiln-line)] transition-colors duration-150 hover:text-ink disabled:cursor-not-allowed ${s.chip} ${s.text} ${ring}`}\n          >\n            <ActionSwapText text={expanded ? lessLabel : moreLabel(hidden)} effect=\"roll\" />\n          </motion.button>\n        )}\n      </AnimatePresence>\n",
    ],
    [
      "    </div>\n  );\n}\n",
      "    </div>\n  );\n\n  // With a fold, the chips sit in a frame that springs to their new height as the fold opens and closes.\n  return maxVisible === undefined ? (\n    group\n  ) : (\n    <div ref={frame} className=\"min-w-0\">\n      {group}\n    </div>\n  );\n}\n",
    ],
  ],
  // Target size: the clear button keeps its 24 px circle, and a ::before widens what it catches to 32 px. A clearable
  // search field (type="search") also drew the browser's own clear glyph beside it; it now hides that one.
  "text-entry/input.tsx": [
    [
      'className="grid size-6 shrink-0 place-items-center rounded-full text-ink-faint transition-colors hover:bg-tint',
      'className="relative grid size-6 shrink-0 place-items-center rounded-full text-ink-faint transition-colors before:absolute before:-inset-1 before:rounded-full hover:bg-tint',
    ],
    [
      "placeholder:text-ink-faint disabled:cursor-not-allowed ${s.text}`}",
      'placeholder:text-ink-faint disabled:cursor-not-allowed ${clearable ? "[&::-webkit-search-cancel-button]:hidden" : ""} ${s.text}`}',
    ],
  ],
  // A position utility in `className` (absolute, fixed, sticky) now replaces the button's own `relative`. Utilities for
  // one property don't override each other by their order in `class`, so `relative` used to win over a caller's
  // `absolute`. The other three still give the ::before layer and the indicator dot their containing block.
  "actions/icon-button.tsx": [
    [
      "const spring = springs.glide;\n",
      "const spring = springs.glide;\n// A caller's absolute, fixed or sticky (in `className`) replaces the button's own `relative`.\nconst POSITIONED = /(?:^|\\s)(?:absolute|fixed|sticky)(?=\\s|$)/;\n",
    ],
    ["className={`relative isolate inline-grid", 'className={`${POSITIONED.test(className) ? "" : "relative "}isolate inline-grid'],
  ],
  // Two additions the Panelo blocks needed: `columns` lays the options out in a grid (Appearance settings used
  // arbitrary selectors for it), and `hideLabel` keeps the label for screen readers only (Planner calendar's "Going?").
  "choice/radio-group.tsx": [
    [
      '  orientation?: "vertical" | "horizontal";\n',
      '  orientation?: "vertical" | "horizontal";\n  /** Up to this many columns, in a grid that wraps, e.g. 3 for theme previews. A narrow container gets fewer, so a\n   *  column is never narrower than 9rem (cards) or 7rem (list). */\n  columns?: number;\n  /** Keep the label and description for screen readers only, when the context already says what the choice is. */\n  hideLabel?: boolean;\n',
    ],
    ['  orientation = "vertical",\n', '  orientation = "vertical",\n  columns,\n  hideLabel = false,\n'],
    [
      '  const gap = cards ? (orientation === "horizontal" ? "gap-3" : "gap-2") : orientation === "horizontal" ? "gap-x-6 gap-y-3" : "gap-3";',
      '  // Up to `columns` tracks, each at least its share of the row and never narrower than 9rem (cards) or 7rem (list),\n  // so a narrow container drops to fewer columns instead of squeezing them.\n  const grid =\n    columns && columns > 1\n      ? { gridTemplateColumns: `repeat(auto-fill, minmax(max(${cards ? 9 : 7}rem, calc((100% - ${(columns - 1) * (cards ? 0.75 : 1.5)}rem) / ${columns})), 1fr))` }\n      : undefined;\n  const gap = grid\n    ? cards\n      ? "gap-3"\n      : "gap-x-6 gap-y-3"\n    : cards\n      ? orientation === "horizontal"\n        ? "gap-3"\n        : "gap-2"\n      : orientation === "horizontal"\n        ? "gap-x-6 gap-y-3"\n        : "gap-3";',
    ],
    ['        <div className="flex flex-col gap-0.5">\n          {label && (', '        <div className={`flex flex-col gap-0.5 ${hideLabel ? "sr-only" : ""}`}>\n          {label && ('],
    [
      'className={`flex ${orientation === "horizontal" ? "flex-row flex-wrap" : "flex-col"} ${gap}`}\n      >',
      'className={`${grid ? "grid" : `flex ${orientation === "horizontal" ? "flex-row flex-wrap" : "flex-col"}`} ${gap}`}\n        style={grid}\n      >',
    ],
    // Tiles, the gliding ring, per-option icons and a reason a disabled option is off, from Arc's Radio cards (the
    // forms track; src/core/forms.tsx has the ring).
    [
      "import { springs } from \"../../../../core/motion.js\";\n",
      "import { springs } from \"../../../../core/motion.js\";\nimport { useGlideRing } from \"../../../../core/forms.js\";\n",
    ],
    [
      "  /** Right side of a card, e.g. a price. */\n  meta?: ReactNode;\n  disabled?: boolean;\n",
      "  /** Right side of a card, e.g. a price. Under the text in a tile, in larger type. */\n  meta?: ReactNode;\n  /** A 16 px glyph before the label in cards and tiles, e.g. `<Truck />`. */\n  icon?: ReactNode;\n  disabled?: boolean;\n  /** Shown in place of the description while the option is disabled, e.g. \"Not available for PO boxes\". */\n  disabledReason?: ReactNode;\n",
    ],
    [
      "  /** List: a radio with its text. Cards: one bordered card per option. */\n  layout?: \"list\" | \"cards\";\n",
      "  /** List: a radio with its text. Cards: one bordered card per option. Tiles: cards in a grid, the radio in the corner\n   *  and the meta (a price) under the text, lined up across a row; for plans and shipping speeds. */\n  layout?: \"list\" | \"cards\" | \"tiles\";\n  /** One selection ring springs from card to card as the choice moves. On by default for tiles; cards and tiles only. */\n  glide?: boolean;\n",
    ],
    [
      "  layout = \"list\",\n",
      "  layout = \"list\",\n  glide,\n",
    ],
    [
      "  const cards = layout === \"cards\";\n",
      "  const tiles = layout === \"tiles\";\n  const cards = layout === \"cards\" || tiles;\n",
    ],
    [
      "  const tabStop = enabled.includes(checkedIndex) ? checkedIndex : enabled[0];\n",
      "  const tabStop = enabled.includes(checkedIndex) ? checkedIndex : enabled[0];\n  // One ring over the checked card that springs to the next one (Arc's Radio cards).\n  const gliding = cards && (glide ?? tiles);\n  const groupRef = useRef<HTMLDivElement>(null);\n  const ringStyle = useGlideRing(groupRef, checkedIndex, reduce, gliding);\n",
    ],
    [
      "  // so a narrow container drops to fewer columns instead of squeezing them.\n",
      "  // so a narrow container drops to fewer columns instead of squeezing them.\n  // Tiles without `columns` fill the row with as many 11rem columns as fit.\n",
    ],
    [
      "      ? { gridTemplateColumns: `repeat(auto-fill, minmax(max(${cards ? 9 : 7}rem, calc((100% - ${(columns - 1) * (cards ? 0.75 : 1.5)}rem) / ${columns})), 1fr))` }\n      : undefined;\n",
      "      ? { gridTemplateColumns: `repeat(auto-fill, minmax(max(${cards ? 9 : 7}rem, calc((100% - ${(columns - 1) * (cards ? 0.75 : 1.5)}rem) / ${columns})), 1fr))` }\n      : tiles\n        ? { gridTemplateColumns: \"repeat(auto-fill, minmax(min(100%, 11rem), 1fr))\" }\n        : undefined;\n",
    ],
    [
      "        className={`${grid ? \"grid\" : `flex ${orientation === \"horizontal\" ? \"flex-row flex-wrap\" : \"flex-col\"}`} ${gap}`}\n",
      "        ref={groupRef}\n        className={`${grid ? \"grid\" : `flex ${orientation === \"horizontal\" ? \"flex-row flex-wrap\" : \"flex-col\"}`} ${gap} ${gliding ? \"relative\" : \"\"}`}\n",
    ],
    [
      "      >\n        {options.map((o, i) => {\n",
      "      >\n        {gliding && <motion.span aria-hidden style={ringStyle} className=\"pointer-events-none absolute left-0 top-0 z-[1] rounded-menu shadow-[inset_0_0_0_1.5px_var(--kiln-signal)]\" />}\n        {options.map((o, i) => {\n",
    ],
    [
      "          const red = invalid && !cards;\n",
      "          const red = invalid && !cards;\n          const description = off && o.disabledReason ? o.disabledReason : o.description;\n",
    ],
    [
      "              aria-describedby={[o.description && `${id}-${i}-description`, o.meta && `${id}-${i}-meta`].filter(Boolean).join(\" \") || undefined}\n",
      "              aria-describedby={[description && `${id}-${i}-description`, o.meta && `${id}-${i}-meta`].filter(Boolean).join(\" \") || undefined}\n",
    ],
    [
      "              className={`group flex text-left disabled:cursor-not-allowed disabled:opacity-50 ${\n                cards\n                  ? `items-center gap-3 rounded-menu transition-[background-color,box-shadow] duration-150 ${md ? \"p-4\" : \"p-3\"} ${orientation === \"horizontal\" ? \"min-w-0 flex-1\" : \"w-full\"} ${\n                      on ? \"bg-signal-wash shadow-[inset_0_0_0_1px_var(--kiln-signal)]\" : \"bg-panel shadow-[inset_0_0_0_1px_var(--kiln-line)] enabled:hover:bg-inset\"\n                    } ${FOCUS}`\n                  : \"items-start gap-2 outline-none\"\n",
      "              data-glide-item={gliding ? \"\" : undefined}\n              className={`group text-left disabled:cursor-not-allowed disabled:opacity-50 ${\n                cards\n                  ? `${tiles ? \"grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1\" : \"flex items-center gap-3\"} rounded-menu transition-[background-color,box-shadow] duration-150 ${md ? \"p-4\" : \"p-3\"} ${orientation === \"horizontal\" ? \"min-w-0 flex-1\" : \"w-full\"} ${\n                      on\n                        ? `bg-signal-wash ${gliding ? \"shadow-[inset_0_0_0_1px_var(--kiln-line)]\" : \"shadow-[inset_0_0_0_1px_var(--kiln-signal)]\"}`\n                        : \"bg-panel shadow-[inset_0_0_0_1px_var(--kiln-line)] enabled:hover:bg-inset\"\n                    } ${FOCUS}`\n                  : \"flex items-start gap-2 outline-none\"\n",
    ],
    [
      "              <span className=\"flex h-5 shrink-0 items-center\">\n",
      "              <span className={`flex h-5 shrink-0 items-center ${tiles ? \"col-start-2 row-start-1\" : \"\"}`}>\n",
    ],
    [
      "              <span className=\"flex min-w-0 flex-1 flex-col gap-0.5\">\n                <span id={`${id}-${i}-label`} className={`text-ink ${cards ? \"font-medium\" : \"\"} ${md ? \"text-body leading-5\" : \"text-label leading-5\"}`}>\n",
      "              <span className={`flex min-w-0 flex-1 flex-col gap-0.5 ${tiles ? \"col-start-1 row-start-1\" : \"\"}`}>\n                <span id={`${id}-${i}-label`} className={`text-ink ${cards ? \"font-medium\" : \"\"} ${md ? \"text-body leading-5\" : \"text-label leading-5\"} ${o.icon && cards ? \"flex items-center gap-2\" : \"\"}`}>\n                  {o.icon && cards && <span className={`flex shrink-0 [&_svg]:size-4 ${on ? \"text-ink\" : \"text-ink-muted\"}`}>{o.icon}</span>}\n",
    ],
    [
      "                {o.description && (\n                  <span id={`${id}-${i}-description`} className={`text-ink-muted ${md ? \"text-label leading-5\" : \"text-caption leading-4\"}`}>\n                    {o.description}\n",
      "                {description && (\n                  <span id={`${id}-${i}-description`} className={`text-ink-muted ${md ? \"text-label leading-5\" : \"text-caption leading-4\"}`}>\n                    {description}\n",
    ],
    [
      "                <span id={`${id}-${i}-meta`} className={`shrink-0 font-medium tabular-nums text-ink ${md ? \"text-body leading-5\" : \"text-label leading-5\"}`}>\n",
      "                <span\n                  id={`${id}-${i}-meta`}\n                  className={`shrink-0 font-medium tabular-nums text-ink ${\n                    tiles ? `col-span-2 row-start-2 mt-2 ${md ? \"text-title-sm leading-6\" : \"text-body-lg leading-[22px]\"}` : md ? \"text-body leading-5\" : \"text-label leading-5\"\n                  }`}\n                >\n",
    ],
  ],
  // Accessibility fix (WAI-ARIA APG, Tabs): the panel was always a Tab stop, so a panel that starts with a field took
  // two Tabs to reach it, and its focus ring hugged the content. It is a stop now only while nothing in it can take focus.
  "navigation/tabs.tsx": [
    [
      'const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";\n',
      `const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
// What can take focus inside a panel.
const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';
`,
    ],
    [
      "  const move = reduce ? { duration: 0 } : spring;\n",
      "  const move = reduce ? { duration: 0 } : spring;\n  // The panel is a Tab stop only while nothing in it can take focus; otherwise Tab goes from the tab straight to\n  // the panel's first control.\n  const panel = useRef<HTMLDivElement>(null);\n  const [panelStop, setPanelStop] = useState(true);\n  useEffect(() => {\n    setPanelStop(!panel.current?.querySelector(TABBABLE));\n  });\n",
    ],
    ["          tabIndex={0}\n          // Opacity only", "          ref={panel}\n          tabIndex={panelStop ? 0 : undefined}\n          // Opacity only"],
  ],
  // The Dark fills mixed hard-coded hex colours into transparent; they now mix the status tokens, at the same strengths.
  "feedback/alert-banner.tsx": [
    ["color-mix(in_srgb,#12a150_20%,transparent)", "color-mix(in_srgb,var(--kiln-positive)_20%,transparent)"],
    ["color-mix(in_srgb,#f5a524_18%,transparent)", "color-mix(in_srgb,var(--kiln-caution)_18%,transparent)"],
    ["color-mix(in_srgb,#e5484d_20%,transparent)", "color-mix(in_srgb,var(--kiln-critical)_20%,transparent)"],
  ],
  // The resolving glow mixed hard-coded violets; it now mixes the AI tokens, at the same strengths.
  "effects/content-resolve.tsx": [
    [
      "bg-[radial-gradient(closest-side,rgb(124_108_240/0.55),rgb(124_108_240/0.18)_55%,transparent)]",
      "bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--kiln-ai)_55%,transparent),color-mix(in_srgb,var(--kiln-ai)_18%,transparent)_55%,transparent)]",
    ],
    [
      "dark:bg-[radial-gradient(closest-side,rgb(185_175_255/0.6),rgb(185_175_255/0.2)_55%,transparent)]",
      "dark:bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--kiln-ai-ink)_60%,transparent),color-mix(in_srgb,var(--kiln-ai-ink)_20%,transparent)_55%,transparent)]",
    ],
  ],
  // The artwork's Dark colour was white at 85%; it is the ink token at 85% (its Light colour is ink at 32%).
  // Then Arc's CTA section folds in (the site-blocks port): `align="center"` for a centered closing section, and `note`
  // for fine print under the buttons. The default, `align="start"` without a note, looks and behaves as before.
  "marketing/cta-banner.tsx": [
    ["dark:text-[color-mix(in_srgb,var(--kiln-glint)_85%,transparent)]", "dark:text-[color-mix(in_srgb,var(--kiln-ink)_85%,transparent)]"],
    ["  /** Heading level of the headline. Default 2. */\n  headingLevel?: 2 | 3;\n", "  /** Heading level of the headline. Default 2. */\n  headingLevel?: 2 | 3;\n  /** \"start\": the copy and buttons side by side (default). \"center\": a centered closing section, the buttons under the copy. */\n  align?: \"start\" | \"center\";\n  /** Fine print under the buttons, e.g. \"No credit card required\". */\n  note?: ReactNode;\n"],
    ["headingLevel = 2, className = \"\" }: CtaBannerProps) {", "headingLevel = 2, align = \"start\", note, className = \"\" }: CtaBannerProps) {"],
    ["  const H = `h${headingLevel}` as \"h2\" | \"h3\";\n", "  const H = `h${headingLevel}` as \"h2\" | \"h3\";\n  const centered = align === \"center\";\n"],
    ["<div className=\"relative flex flex-col gap-6 p-6 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-10 @2xl:p-10\">\n        <div className=\"min-w-0 max-w-[520px]\">", "<div\n        className={`relative flex flex-col gap-6 ${\n          centered ? \"items-center px-6 py-14 text-center @2xl:gap-8 @2xl:px-10 @2xl:py-20\" : \"p-6 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-10 @2xl:p-10\"\n        }`}\n      >\n        <div className={`min-w-0 ${centered ? \"max-w-[560px]\" : \"max-w-[520px]\"}`}>"],
    ["        <div className=\"flex shrink-0 flex-col gap-3 @md:flex-row @md:items-center\">\n          <Action a={primary} className={`${btn} group bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary`}>\n            {primary.label}\n            <ArrowRight size={16} strokeWidth={1.5} aria-hidden className=\"transition-transform duration-200 motion-safe:group-hover:translate-x-0.5\" />\n          </Action>\n          {secondary && (\n            <Action a={secondary} className={`${btn} bg-inset text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 dark:bg-float`}>\n              {secondary.label}\n            </Action>\n          )}\n        </div>\n", "        <div className={`flex shrink-0 flex-col gap-3 ${centered ? \"self-stretch @md:items-center @md:self-auto\" : \"\"}`}>\n          <div className={`flex flex-col gap-3 @md:flex-row @md:items-center ${centered ? \"@md:justify-center\" : \"\"}`}>\n            <Action a={primary} className={`${btn} group bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary`}>\n              {primary.label}\n              <ArrowRight size={16} strokeWidth={1.5} aria-hidden className=\"transition-transform duration-200 motion-safe:group-hover:translate-x-0.5\" />\n            </Action>\n            {secondary && (\n              <Action a={secondary} className={`${btn} bg-inset text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 dark:bg-float`}>\n                {secondary.label}\n              </Action>\n            )}\n          </div>\n          {note && <p className={`text-label leading-5 text-ink-muted ${centered ? \"text-center\" : \"@2xl:text-right\"}`}>{note}</p>}\n        </div>\n"],
  ],
  // At 320 px (WCAG reflow) the three buttons no longer fit one row: the approvals wrap under Deny, on the right.
  "ai-agents/approval-request.tsx": [
    ["so the three buttons always share one row.", "so the three buttons share one row wherever they fit."],
    ['className="flex w-full items-center gap-1.5 motion-reduce:transform-none!"', 'className="flex w-full flex-wrap items-center justify-end gap-1.5 motion-reduce:transform-none!"'],
  ],
  // With one neighbour each side the row needs about 304 px, more than a 320 px phone leaves: below 21rem the
  // neighbours step aside, as they already did for four-digit page counts below 560 px.
  "navigation/pagination.tsx": [
    ["1 keeps the pager at about 300 px, so it fits a phone.", "1 keeps the pager at about 300 px; in a narrower container only the ends and the current page show."],
    [
      "  // Four-digit pages don't fit a phone-width row: there the neighbours step aside and the arrows reach them.\n  const tight = count >= 1000;",
      "  // Where the row would not fit, the neighbours step aside and the arrows reach them: below 21rem (a 320 px phone),\n  // or below 560 px once page numbers reach four digits.\n  const narrow = count >= 1000 ? \"@max-[560px]:hidden\" : \"@max-[21rem]:hidden\";",
    ],
    ['className={tight && s !== page && s !== 1 && s !== count ? "@max-[560px]:hidden" : undefined}', "className={s !== page && s !== 1 && s !== count ? narrow : undefined}"],
  ],
  // The cards' minimum widths could exceed their container on a 320 px phone; the header and the total row now wrap.
  "charts/compare-bars.tsx": [
    ["flex min-w-[280px] flex-[2_1_360px] flex-col", "flex min-w-[min(280px,100%)] flex-[2_1_360px] flex-col"],
    ['<div className="flex items-start justify-between gap-3">', '<div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">'],
    ['<div className="mt-5 flex items-center gap-x-3">', '<div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">'],
    ["flex min-w-[200px] flex-[1_1_200px] flex-col gap-4", "flex min-w-[min(200px,100%)] flex-[1_1_200px] flex-col gap-4"],
  ],
  "data-display/brand-mark.tsx": [["UI Stacks ships no brand logo files", "Kiln ships no brand logo files"]],
  "data-display/leaderboard.tsx": [['"Deals closed · Stacks CRM"', '"Deals closed · this quarter"']],
  "charts/ring-stats.tsx": [['"Nov 9 – 15 · Stacks CRM"', '"Nov 9 – 15 · Sales team"']],
  // Accessibility fix: a focusable button inside role="option" is nested-interactive (axe, WCAG 4.1.2). The remove
  // control becomes a pointer-only target; keyboard users already remove a highlighted search with Delete.
  "text-entry/search-input.tsx": [
    [
      `                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={\`Remove \${r}\`}
                      onClick={(e) => {`,
      `                    {/* Kiln: pointer-only, since a button inside role="option" is nested-interactive. Keyboard users press Delete. */}
                    <span
                      aria-hidden
                      title={\`Remove \${r}\`}
                      onClick={(e) => {`,
    ],
    [
      `                      <X size={16} strokeWidth={1.5} />
                    </button>`,
      `                      <X size={16} strokeWidth={1.5} />
                    </span>`,
    ],
  ],
  // Robustness fix: a frame's timestamp can be earlier than the performance.now() taken when playback starts, so the
  // first step could be negative and move the playhead backwards (below 0 at the start).
  "data-display/audio-player.tsx": [["const dt = Math.min(0.25, (now - last) / 1000);", "const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));"]],
  // The share link must point at the adopter's own waitlist; example.com is reserved for documentation (RFC 2606).
  "marketing/waitlist-form.tsx": [
    ['/** The base of the share link. Default "https://uistacks.dev/waitlist". */', '/** The base of the share link: set it to your own waitlist page. The default is a placeholder, "https://example.com/waitlist". */'],
    ['shareUrl = "https://uistacks.dev/waitlist",', 'shareUrl = "https://example.com/waitlist",'],
  ],
  "ai-chat/generation-progress.tsx": [
    ["text-[#5847c9] dark:text-[#b9afff]", "text-ai-ink"],
    ['tone = "text-[#8C59FF] dark:text-[#B4A0FF]"', 'tone = "text-ai"'],
    ["bg-[#5847c9]/25 dark:bg-[#b9afff]/30", "bg-ai/25"],
    ["bg-[#5847c9] dark:bg-[#b9afff]", "bg-ai"],
    ["bg-[#eeecfc] dark:bg-[#7c6cf0]/20", "bg-ai-wash"],
    ["bg-[linear-gradient(90deg,#8f80f0,#5847c9)] dark:bg-[linear-gradient(90deg,#7c6cf0,#b9afff)]", "bg-[linear-gradient(90deg,var(--kiln-ai-from),var(--kiln-ai-to))]"],
    // Accessibility fix: with reduced motion the output panel leaves at once, but the header's buttons faded out over
    // the spring. For about half a second the Show/Hide button still said aria-expanded="true" and pointed at the
    // removed panel (axe aria-valid-attr-value). With reduced motion the three header buttons now leave at once too.
    ["exit={{ opacity: 0, scale: 0.9 }} transition={spring}", "exit={{ opacity: 0, scale: 0.9, transition: reduce ? { duration: 0 } : spring }} transition={spring}"],
    // The queue's sweep mixed hard-coded violets; it now mixes the AI ink token, at the same strengths.
    [
      "bg-[linear-gradient(90deg,transparent,rgb(88_71_201/0.35),transparent)] dark:bg-[linear-gradient(90deg,transparent,rgb(185_175_255/0.4),transparent)]",
      "bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-ai-ink)_35%,transparent),transparent)] dark:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-ai-ink)_40%,transparent),transparent)]",
    ],
    // The AI mark is exported, so the chat components can share it (Message's assistant avatar, Chat panel).
    [
      '/* The AI mark: an outlined 4-point star, a small filled star and a dot, in violet. */\nfunction AiSparkle({ size = 20, className = "", tone = "text-ai" }: { size?: number; className?: string; tone?: string }) {',
      'export interface AiSparkleProps {\n  /** Width and height in px, e.g. 16 inside a 28 px avatar. Default 20. */\n  size?: number;\n  /** A text colour class for the mark, e.g. "text-ai-ink" on an `ai-wash` tile. Default "text-ai". */\n  tone?: string;\n  className?: string;\n}\n\n/** The AI mark: an outlined 4-point star, a small filled star and a dot, in violet. It is decorative (aria-hidden), so\n *  say in text what it marks. */\nexport function AiSparkle({ size = 20, className = "", tone = "text-ai" }: AiSparkleProps) {',
    ],
  ],
  // Accessibility fix: the "no matches" message sat inside role="listbox", which may only hold options and groups
  // (axe aria-required-children). It now follows the listbox inside the popup. The empty listbox is 0px tall, so
  // nothing moves, and the live region still reads "0 results".
  "choice/combobox.tsx": [
    [
      `                {flat.length === 0 && <div className="px-2.5 py-6 text-center text-label leading-5 text-ink-muted">{emptyText(query ?? "")}</div>}
`,
      "",
    ],
    [
      `                })}
              </div>
            </motion.div>`,
      `                })}
              </div>
              {/* Kiln: outside the listbox, which may only hold options and groups. */}
              {flat.length === 0 && <div className="px-2.5 py-6 text-center text-label leading-5 text-ink-muted">{emptyText(query ?? "")}</div>}
            </motion.div>`,
    ],
  ],
  "data-display/code-block.tsx": [
    ['kw: "text-[#7c3aed] dark:text-[#c4b5fd]"', 'kw: "text-code-keyword"'],
    ['str: "text-[#157438] dark:text-[#86efac]"', 'str: "text-code-string"'],
  ],
  "effects/confetti.tsx": [
    [
      'export const CONFETTI_COLORS = ["#1e6af1", "#7fb2ff", "#a78bfa", "#7dd3b0", "#f5c45e", "#a1a1aa", "#d4d4d8"];',
      'export const CONFETTI_COLORS = ["var(--kiln-signal)", "var(--kiln-viz-1)", "var(--kiln-ai)", "var(--kiln-positive)", "var(--kiln-caution)", "var(--kiln-ink-faint)", "var(--kiln-rail-strong)"];',
    ],
    ['|| "#1e6af1"', '|| "#0076a7"'],
  ],
  "feedback/empty-state.tsx": [
    ['<stop stopColor="#8C59FF" />', '<stop style={{ stopColor: "var(--kiln-ai)" }} />'],
    ['<stop offset="1" stopColor="#5DB7E1" />', '<stop offset="1" style={{ stopColor: "var(--kiln-signal)" }} />'],
  ],
  // The split variant, folded in from beUI's bouncy accordion (named in the header through ALSO_FROM): rows joined in
  // one card; an open item springs out (springs.wobble on the height) and stands apart, and its neighbours round their
  // corners. Every variant closes on the plain spring, so a height never dips below 0.
  "navigation/accordion.tsx": [
    ["export type AccordionVariant = \"plain\" | \"contained\" | \"separated\";", "export type AccordionVariant = \"plain\" | \"contained\" | \"separated\" | \"split\";"],
    ["  /** Plain divider rows, rows inside one card, or one card per item. */", "  /** Plain divider rows, rows inside one card, one card per item, or \"split\": rows joined in one card, where an open\n   *  item springs out into a card of its own. */"],
    ["  separated: \"flex flex-col\",\n};", "  separated: \"flex flex-col\",\n  split: \"flex flex-col\",\n};"],
    ["trigger: { plain: \"min-h-12 gap-3 px-3 py-3\", contained: \"min-h-12 gap-3 px-3 py-3\", separated: \"min-h-12 gap-3 px-4 py-3\" },", "trigger: { plain: \"min-h-12 gap-3 px-3 py-3\", contained: \"min-h-12 gap-3 px-3 py-3\", separated: \"min-h-12 gap-3 px-4 py-3\", split: \"min-h-12 gap-3 px-4 py-3\" },"],
    ["body: { plain: \"px-3 pb-3\", contained: \"px-3 pb-4\", separated: \"px-4 pb-4\" },", "body: { plain: \"px-3 pb-3\", contained: \"px-3 pb-4\", separated: \"px-4 pb-4\", split: \"px-4 pb-4\" },"],
    ["trigger: { plain: \"min-h-10 gap-2.5 px-2.5 py-2.5\", contained: \"min-h-10 gap-2.5 px-2.5 py-2.5\", separated: \"min-h-10 gap-2.5 px-3.5 py-2.5\" },", "trigger: { plain: \"min-h-10 gap-2.5 px-2.5 py-2.5\", contained: \"min-h-10 gap-2.5 px-2.5 py-2.5\", separated: \"min-h-10 gap-2.5 px-3.5 py-2.5\", split: \"min-h-10 gap-2.5 px-3.5 py-2.5\" },"],
    ["body: { plain: \"px-2.5 pb-2.5\", contained: \"px-2.5 pb-3\", separated: \"px-3.5 pb-3\" },", "body: { plain: \"px-2.5 pb-2.5\", contained: \"px-2.5 pb-3\", separated: \"px-3.5 pb-3\", split: \"px-3.5 pb-3\" },"],
    ["    stack: \"gap-3\",\n", "    stack: \"gap-3\",\n    // split: how far an open item stands apart from the rows around it, in px\n    split: 12,\n"],
    ["    stack: \"gap-2\",\n", "    stack: \"gap-2\",\n    split: 8,\n"],
    ["      {items.map((item) => {\n        const open = openValues.includes(item.value);\n", "      {items.map((item, index) => {\n        const open = openValues.includes(item.value);\n        // split: an open item, and the rows either side of it, round their corners and stand apart.\n        const prevOpen = index > 0 && openValues.includes(items[index - 1]!.value);\n        const nextOpen = index < items.length - 1 && openValues.includes(items[index + 1]!.value);\n        const startsGroup = open || index === 0 || prevOpen;\n        const endsGroup = open || index === items.length - 1 || nextOpen;\n        const apart = index > 0 && (open || prevOpen);\n"],
    ["          variant === \"separated\" ? (open ? \"rounded-t-menu\" : \"rounded-menu\") : s.radius;", "          variant === \"separated\"\n            ? open\n              ? \"rounded-t-menu\"\n              : \"rounded-menu\"\n            : variant === \"split\"\n              ? `${startsGroup ? \"rounded-t-menu\" : \"\"} ${endsGroup && !open ? \"rounded-b-menu\" : \"\"}`\n              : s.radius;"],
    ["              : `rounded-menu ${card}`;", "              : variant === \"split\"\n                ? `${card} transition-[border-radius] duration-300 ease-glide ${startsGroup ? \"rounded-t-menu\" : \"\"} ${endsGroup ? \"rounded-b-menu\" : \"\"}`\n                : `rounded-menu ${card}`;"],
    ["          <div key={item.value} className={wrapper}>", "          <motion.div\n            key={item.value}\n            className={wrapper}\n            initial={false}\n            animate={variant === \"split\" ? { marginTop: apart ? s.split : 0 } : undefined}\n            transition={reduce ? { duration: 0 } : spring}\n          >"],
    ["            </AnimatePresence>\n          </div>\n", "            </AnimatePresence>\n          </motion.div>\n"],
    ["animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}", "animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : variant === \"split\" ? springs.wobble : spring}"],
    ["                  exit={{ height: 0, opacity: 0 }}\n                  transition={reduce ? { duration: 0 } : { height: spring, opacity: { duration: 0.2 } }}", "                  // split opens on a springy bounce; every variant closes without one, so the height never dips below 0.\n                  exit={{ height: 0, opacity: 0, transition: reduce ? { duration: 0 } : { height: spring, opacity: { duration: 0.2 } } }}\n                  transition={reduce ? { duration: 0 } : { height: variant === \"split\" ? springs.wobble : spring, opacity: { duration: 0.2 } }}"],
  ],
  // Arc's stack of past issues (see ALSO_FROM): the publication types, the `issues` prop, the issue card and stack,
  // and the tray at the top of the card. Generated from a diff of the ported file; keep each hunk whole.
  "marketing/newsletter-signup.tsx": [
    [
      "import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from \"react\";\nimport { AnimatePresence, motion } from \"motion/react\";\nimport { ArrowLeft, Check, Loader2 } from \"lucide-react\";\n",
      "import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from \"react\";\nimport { AnimatePresence, motion, type Transition, type Variants } from \"motion/react\";\nimport { ArrowLeft, Check, Loader2 } from \"lucide-react\";\n",
    ],
    [
      "import { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\n\n",
      "import { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\nimport { durations, springs } from \"../../../../core/motion.js\";\n\n",
    ],
    [
      "\nexport interface NewsletterSignupProps {\n",
      "\n/** One story teased in an issue. */\nexport interface NewsletterSignupStory {\n  /** e.g. \"Naming colours by role, not by hue\". */\n  title: string;\n  /** Reading time in minutes, e.g. 5. */\n  minutes: number;\n  /** A square thumbnail, e.g. \"/issues/52/reading-nook.jpg\". It is decorative, so it has no alt text. */\n  image?: string;\n  /** Shown on a neutral tile when there is no image, e.g. <BookOpen size={16} strokeWidth={1.75} />. */\n  icon?: ReactNode;\n}\n\n/** One issue as it appears on the stack. */\nexport interface NewsletterSignupIssue {\n  /** e.g. 52. */\n  number: number;\n  /** The send date as it should read, e.g. \"Thursday, January 7\". */\n  date: string;\n  /** e.g. \"Tokens that survive a rebrand\". */\n  subject: string;\n  /** Up to three stories; any more are left out. */\n  stories: NewsletterSignupStory[];\n}\n\n/** The newsletter behind the form: its recent issues, and the next one, which joins them when someone subscribes. */\nexport interface NewsletterSignupPublication {\n  /** The masthead, e.g. \"Slow Pixels\". */\n  name: string;\n  /** The next issue. On success it lands on the front of the stack, addressed to the new reader. */\n  upcoming: NewsletterSignupIssue;\n  /** Recent issues, newest first; the first three make the stack. */\n  recent: NewsletterSignupIssue[];\n}\n\nexport interface NewsletterSignupProps {\n",
    ],
    [
      "  errorMessage?: string;\n  className?: string;\n",
      "  errorMessage?: string;\n  /** A stack of recent issues in a tray at the top of the card. On success the upcoming issue, addressed to the new\n   *  reader, lands on the front and the others step back. Leave it out for the plain card. */\n  issues?: NewsletterSignupPublication;\n  className?: string;\n",
    ],
    [
      "\n/**\n",
      "\n/** How far each issue behind the front one peeks out above it, in px. */\nconst STEP = 12;\n/** An outline, and a shade that darkens the issues further back. Every depth has both shadows, so the change can ease. */\nconst PAPER = [\n  \"shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent),inset_0_0_0_999px_color-mix(in_srgb,var(--kiln-shade)_0%,transparent)]\",\n  \"shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent),inset_0_0_0_999px_color-mix(in_srgb,var(--kiln-shade)_3%,transparent)]\",\n  \"shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent),inset_0_0_0_999px_color-mix(in_srgb,var(--kiln-shade)_6%,transparent)]\",\n];\n\n/** One issue: masthead, date (and on the new one, who it is for), subject, and up to three stories. */\nfunction IssueCard({ issue, name, to }: { issue: NewsletterSignupIssue; name: string; to?: string }) {\n  return (\n    <>\n      <span className=\"flex items-baseline justify-between gap-3\">\n        <span className=\"truncate text-lead font-medium leading-6 tracking-[-0.011em] text-ink\">{name}</span>\n        <span className=\"shrink-0 text-caption leading-4 tabular-nums text-ink-muted\">Issue {issue.number}</span>\n      </span>\n      <span className=\"mt-0.5 flex min-w-0 gap-1.5 whitespace-nowrap text-caption leading-4 text-ink-muted\">\n        {/* Once the issue is addressed, the reader matters more than the date on a narrow card. */}\n        <span className={to ? \"@max-[24rem]:hidden\" : \"\"}>{issue.date}</span>\n        {to && (\n          <>\n            <span aria-hidden className=\"@max-[24rem]:hidden\">\n              \u00b7\n            </span>\n            <span className=\"min-w-0 truncate\">\n              To <span className=\"text-ink\">{to}</span>\n            </span>\n          </>\n        )}\n      </span>\n      <span className=\"mt-4 block text-balance border-t border-line pt-4 text-lead font-medium leading-6 tracking-[-0.011em] text-ink\">{issue.subject}</span>\n      <ul className=\"mt-3 grid gap-2.5\">\n        {issue.stories.slice(0, 3).map((story) => (\n          <li key={story.title} className={`grid min-h-10 items-center gap-3 ${story.image || story.icon ? \"grid-cols-[40px_minmax(0,1fr)_auto]\" : \"grid-cols-[minmax(0,1fr)_auto]\"}`}>\n            {story.image ? (\n              <img src={story.image} alt=\"\" width={40} height={40} className=\"block size-10 rounded-control-sm bg-tint object-cover\" />\n            ) : story.icon ? (\n              <span aria-hidden className=\"grid size-10 place-items-center rounded-control-sm bg-tint text-ink-muted\">\n                {story.icon}\n              </span>\n            ) : null}\n            <span className=\"line-clamp-2 text-body leading-5 text-ink-muted\">{story.title}</span>\n            <span className=\"whitespace-nowrap text-caption leading-4 tabular-nums text-ink-muted @max-[22rem]:hidden\">{story.minutes} min</span>\n          </li>\n        ))}\n      </ul>\n    </>\n  );\n}\n\ntype Placement = { depth: number; upcoming: boolean };\n\n/**\n",
    ],
    [
      "/**\n * An email capture card: heading, one line, and the address field with its Subscribe button in one pill. The address\n",
      "/**\n * Recent issues stacked in one grid cell: the front one flat, each one behind it raised and a little smaller so its\n * top edge shows. On success the upcoming issue rises from the form onto the front and the oldest drops away behind.\n */\nfunction IssueStack({ publication, to, reduce }: { publication: NewsletterSignupPublication; to: string; reduce: boolean }) {\n  const issues = (to ? [publication.upcoming, ...publication.recent] : publication.recent).slice(0, 3);\n  // Position rides the spring; opacity settles fast so two issues never read through each other. With reduced motion\n  // the issues take their places at once and only fade in, and leave at once.\n  const variants: Variants = reduce\n    ? {\n        placed: ({ depth }: Placement) => ({ opacity: 1, y: -depth * STEP, scale: 1 - depth * 0.045, transition: { duration: 0, opacity: { duration: durations.fast } } }),\n        away: { opacity: 0, transition: { duration: 0 } },\n      }\n    : {\n        placed: ({ depth }: Placement) => ({ opacity: 1, y: -depth * STEP, scale: 1 - depth * 0.045 }),\n        away: ({ upcoming }: Placement) => (upcoming ? { opacity: 0, y: 56, scale: 1 } : { opacity: 0, y: -3 * STEP, scale: 1 - 3 * 0.045 }),\n      };\n  const settle: Transition = { ...springs.glide, opacity: { duration: durations.instant } };\n  return (\n    <div className=\"grid h-full pt-6 [mask-image:linear-gradient(to_bottom,var(--kiln-ink)_calc(100%-64px),transparent)]\">\n      <AnimatePresence initial={false}>\n        {issues.map((issue, depth) => {\n          const upcoming = issue === publication.upcoming;\n          return (\n            <motion.article\n              key={issue.number}\n              aria-hidden={depth > 0 || undefined}\n              aria-label={depth === 0 ? `${publication.name}, issue ${issue.number}` : undefined}\n              custom={{ depth, upcoming } satisfies Placement}\n              variants={variants}\n              initial=\"away\"\n              animate=\"placed\"\n              exit=\"away\"\n              transition={settle}\n              style={{ zIndex: 3 - depth }}\n              className={`grid min-w-0 origin-top content-start self-start rounded-panel bg-panel px-5 pb-4 pt-5 transition-shadow duration-300 [grid-area:1/1] motion-reduce:transition-none ${PAPER[depth]}`}\n            >\n              <IssueCard issue={issue} name={publication.name} to={upcoming ? to : undefined} />\n            </motion.article>\n          );\n        })}\n      </AnimatePresence>\n    </div>\n  );\n}\n\n/**\n * An email capture card: heading, one line, and the address field with its Subscribe button in one pill. The address\n",
    ],
    [
      " * is checked before sending (an inline error line), the button shows a sending state while `onSubscribe` runs, and\n * the card settles into \"Check your inbox\" with the address and a way back to the form.\n */\n",
      " * is checked before sending (an inline error line), the button shows a sending state while `onSubscribe` runs, and\n * the card settles into \"Check your inbox\" with the address and a way back to the form. With `issues`, a tray at the\n * top holds a stack of recent issues, and subscribing drops the next one, addressed to the reader, onto the front.\n */\n",
    ],
    [
      "  errorMessage = \"We couldn't sign you up. Try again in a moment.\",\n  className = \"\",\n",
      "  errorMessage = \"We couldn't sign you up. Try again in a moment.\",\n  issues,\n  className = \"\",\n",
    ],
    [
      "      aria-labelledby={`${id}-title`}\n      className={`w-full max-w-[480px] rounded-panel bg-panel p-5 shadow-resting sm:p-6 ${className}`}\n    >\n",
      "      aria-labelledby={`${id}-title`}\n      className={`w-full max-w-[480px] rounded-panel bg-panel p-5 shadow-resting sm:p-6 ${issues ? \"@container overflow-hidden\" : \"\"} ${className}`}\n    >\n",
    ],
    [
      "    >\n      <p role=\"status\" aria-live=\"polite\" className=\"sr-only\">\n",
      "    >\n      {issues && (\n        <div className=\"-mx-5 -mt-5 mb-5 h-[232px] overflow-hidden border-b border-line bg-inset px-8 pt-5 @max-[26rem]:h-[216px] @max-[26rem]:px-5 sm:-mx-6 sm:-mt-6 sm:mb-6\">\n          <IssueStack publication={issues} to={status === \"done\" ? email : \"\"} reduce={reduce} />\n        </div>\n      )}\n      <p role=\"status\" aria-live=\"polite\" className=\"sr-only\">\n",
    ],
  ],
  // Arc's visuals under each figure (see ALSO_FROM): the visual types, the `visual` field, the four small charts
  // (the dotted world comes from src/core/content-blocks.ts), and the row they share. Generated like the one above.
  "marketing/stats-band.tsx": [
    [
      "\nimport { useEffect, useRef, useSyncExternalStore, type ReactNode } from \"react\";\nimport { animate, motion, useInView, useReducedMotion } from \"motion/react\";\n",
      "\nimport { useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from \"react\";\nimport { animate, motion, useInView, useReducedMotion } from \"motion/react\";\n",
    ],
    [
      "import { animate, motion, useInView, useReducedMotion } from \"motion/react\";\n\n",
      "import { animate, motion, useInView, useReducedMotion } from \"motion/react\";\nimport { CONTENT_WORLD, CONTENT_WORLD_LAND, contentWorldNearestLand } from \"../../../../core/content-blocks.js\";\n\n",
    ],
    [
      "\nexport interface BandStat {\n",
      "\n/**\n * A small chart under a stat that backs up its number. It draws in after the number has started counting.\n * - `trend`: a sparkline of a series, oldest first, e.g. twelve monthly totals.\n * - `uptime`: one bar per day as a percentage; a day with downtime is shorter and darker.\n * - `distribution`: a histogram of equal bins across 0 to `max`, darker below `marker` (e.g. the median).\n * - `map`: a dotted world with a dot lit for each [longitude, latitude] point.\n */\nexport type StatsBandVisual =\n  | { kind: \"trend\"; values: number[] }\n  | { kind: \"uptime\"; days: number[] }\n  | { kind: \"distribution\"; bins: number[]; max: number; marker: number }\n  | { kind: \"map\"; points: [number, number][] };\n\nexport interface BandStat {\n",
    ],
    [
      "  decimals?: number;\n}\n",
      "  decimals?: number;\n  /** A small chart under the stat, e.g. { kind: \"trend\", values: [141, 148, 162, 171, 184, 203] }. It is decorative, so\n   *  say what it shows in `detail` if it matters. */\n  visual?: StatsBandVisual;\n}\n",
    ],
    [
      "}\n\n/**\n * A wide band of big numbers for a landing page: an optional heading on the left, three or four stats on the right.\n",
      "}\n\ninterface DrawProps {\n  /** True once the band is in view. */\n  shown: boolean;\n  /** No transitions: reduced motion, `paused`, or before hydration. */\n  still: boolean;\n  /** When to start drawing, in ms. */\n  start: number;\n}\n\n/** A visual opens from the left once shown. It hides at once, so it only ever animates in. */\nconst wipe = ({ shown, still, start }: DrawProps) => ({\n  clipPath: shown ? \"inset(0 -4px 0 0)\" : \"inset(0 100% 0 0)\",\n  transition: shown && !still ? `clip-path 1100ms var(--kiln-ease-in-out) ${start}ms` : \"none\",\n});\n\nfunction Trend({ values, ...draw }: { values: number[] } & DrawProps) {\n  const min = Math.min(...values);\n  const span = Math.max(...values) - min || 1;\n  const points = values.map((v, i) => [values.length > 1 ? (i / (values.length - 1)) * 100 : 100, 36 - ((v - min) / span) * 32] as const);\n  const line = points.map(([x, y], i) => `${i ? \"L\" : \"M\"}${x.toFixed(2)} ${y.toFixed(2)}`).join(\" \");\n  const [endX, endY] = points.at(-1) ?? [100, 20];\n  const settle = draw.start + 1000;\n  return (\n    <div className=\"relative mr-[3px] h-full\">\n      <svg viewBox=\"0 0 100 40\" preserveAspectRatio=\"none\" className=\"block size-full overflow-visible\" style={wipe(draw)}>\n        <path d={`${line} L100 40 L0 40 Z`} className=\"fill-rail-strong opacity-30 transition-colors group-hover/stat:fill-viz-1\" />\n        <path d={line} fill=\"none\" strokeWidth={1.5} strokeLinecap=\"round\" strokeLinejoin=\"round\" vectorEffect=\"non-scaling-stroke\" className=\"stroke-ink-muted transition-colors group-hover/stat:stroke-viz-1\" />\n      </svg>\n      <span\n        className=\"absolute -ml-[3.5px] -mt-[3.5px] size-[7px] rounded-full bg-ink-muted shadow-[0_0_0_2px_var(--kiln-panel)] group-hover/stat:bg-viz-1\"\n        style={{\n          left: `${endX}%`,\n          top: `${(endY / 40) * 100}%`,\n          opacity: draw.shown ? 1 : 0,\n          transform: draw.shown ? \"none\" : \"scale(0.3)\",\n          transition: draw.shown && !draw.still ? `opacity 320ms ${settle}ms, transform 400ms var(--kiln-ease-out) ${settle}ms` : \"none\",\n        }}\n      />\n    </div>\n  );\n}\n\n/** Bars that grow from the baseline left to right. Dense ones (a day each) carve their gap out of their own slot. */\nfunction Bars({ bars, dense, shown, still, start }: { bars: { height: number; ink: boolean }[]; dense?: boolean } & DrawProps) {\n  return (\n    <div className={`flex items-end ${dense ? \"h-[56%]\" : \"h-full gap-[3px]\"}`}>\n      {bars.map((bar, j) => (\n        <span\n          key={j}\n          className={`h-full min-w-0 flex-1 origin-bottom ${dense ? \"[clip-path:inset(0_22%_0_22%)]\" : \"rounded-micro\"} ${\n            bar.ink ? \"bg-ink-muted group-hover/stat:bg-viz-1\" : \"bg-rail-strong group-hover/stat:bg-viz-1/40\"\n          }`}\n          style={{\n            transform: `scaleY(${shown ? bar.height : 0})`,\n            transition: shown && !still ? `background-color 200ms, transform 560ms var(--kiln-ease-out) ${start + (j / bars.length) * 420}ms` : \"none\",\n          }}\n        />\n      ))}\n    </div>\n  );\n}\n\nfunction WorldMap({ points, ...draw }: { points: [number, number][] } & DrawProps) {\n  const lit = useMemo(() => new Set(points.map(([lon, lat]) => contentWorldNearestLand(lon, lat))), [points]);\n  const { columns, rows } = CONTENT_WORLD;\n  const at = (i: number) => ({ cx: (i % columns) + 0.5, cy: Math.floor(i / columns) + 0.5 });\n  return (\n    <div className=\"flex h-full\">\n      <svg viewBox={`0 0 ${columns} ${rows}`} className=\"block aspect-[80/30] h-full w-auto overflow-visible\" style={wipe(draw)}>\n        {CONTENT_WORLD_LAND.map((land, i) => (land && !lit.has(i) ? <circle key={i} {...at(i)} r={0.3} className=\"fill-rail-strong group-hover/stat:fill-viz-1/40\" /> : null))}\n        {[...lit].map((i) => (\n          <circle key={i} {...at(i)} r={0.5} className=\"fill-ink-muted group-hover/stat:fill-viz-1\" />\n        ))}\n      </svg>\n    </div>\n  );\n}\n\nfunction Visual({ visual, ...draw }: { visual: StatsBandVisual } & DrawProps) {\n  switch (visual.kind) {\n    case \"trend\":\n      return <Trend values={visual.values} {...draw} />;\n    case \"uptime\":\n      return <Bars dense bars={visual.days.map((d) => ({ height: Math.min(1, Math.max(0.3, 1 - (100 - d) * 0.7)), ink: d < 100 }))} {...draw} />;\n    case \"distribution\": {\n      const peak = Math.max(...visual.bins) || 1;\n      const width = visual.max / visual.bins.length;\n      return <Bars bars={visual.bins.map((n, i) => ({ height: Math.max(0.04, n / peak), ink: i * width < visual.marker }))} {...draw} />;\n    }\n    case \"map\":\n      return <WorldMap points={visual.points} {...draw} />;\n  }\n}\n\n/**\n * A wide band of big numbers for a landing page: an optional heading on the left, three or four stats on the right.\n",
    ],
    [
      " * The first time it scrolls into view each number counts up in turn while a hairline above it draws across, so the\n * eye follows the row. Numbers use tabular figures, so nothing jitters while they count.\n */\n",
      " * The first time it scrolls into view each number counts up in turn while a hairline above it draws across, so the\n * eye follows the row. Numbers use tabular figures, so nothing jitters while they count. A stat can carry a small\n * chart (a trend, an uptime strip, a histogram or a dotted world) that draws in once its number is counting and takes\n * the data colour while the stat is hovered.\n */\n",
    ],
    [
      "  const step = 140;\n\n",
      "  const step = 140;\n  const withVisuals = stats.some((s) => s.visual);\n\n",
    ],
    [
      "          {stats.map((s, i) => (\n            <div key={i} className=\"relative flex min-w-0 flex-col pt-5\">\n              {/* The hairline: a soft track with an ink line that draws across as the number counts. */}\n",
      "          {stats.map((s, i) => (\n            <div key={i} className=\"group/stat relative flex min-w-0 flex-col pt-5\">\n              {/* The hairline: a soft track with an ink line that draws across as the number counts. */}\n",
    ],
    [
      "              {s.detail && <dd className=\"order-3 mt-1 text-pretty text-label leading-5 text-ink-muted\">{s.detail}</dd>}\n            </div>\n",
      "              {s.detail && <dd className=\"order-3 mt-1 text-pretty text-label leading-5 text-ink-muted\">{s.detail}</dd>}\n              {/* Visuals share the bottom row, all one height, so they line up whatever the copy above them does. */}\n              {withVisuals && (\n                <dd aria-hidden className=\"order-4 mt-auto flex h-20 flex-col justify-end pt-6\">\n                  {s.visual && <Visual visual={s.visual} shown={still || inView} still={still} start={i * step + duration * 0.45} />}\n                </dd>\n              )}\n            </div>\n",
    ],
  ],
  // From Arc's Password strength and beUI's Password reveal (the forms track): the eyes, the reveal, the shake, rule
  // counts and the morphing strength word (src/core/forms.tsx). The toggle keeps one name (accessibility fix).
  "text-entry/password-input.tsx": [
    [
      "import { AnimatePresence, motion } from \"motion/react\";\nimport { Eye, EyeOff, Lock, Minus } from \"lucide-react\";\nimport { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\nimport { springs } from \"../../../../core/motion.js\";\n",
      "import { AnimatePresence, animate, motion } from \"motion/react\";\nimport { Lock, Minus } from \"lucide-react\";\nimport { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\nimport { durations, easings, springs } from \"../../../../core/motion.js\";\nimport { EyeLidsGlyph, EyeSlashGlyph, useShake } from \"../../../../core/forms.js\";\nimport { ActionSwapText } from \"../actions/action-swap.js\";\n",
    ],
    [
      "  test: (value: string) => boolean;\n",
      "  test: (value: string) => boolean;\n  /** Characters still missing, shown beside the rule while it is unmet, e.g. (v) => Math.max(0, 12 - v.length). */\n  remaining?: (value: string) => number;\n",
    ],
    [
      "  defaultVisible?: boolean;\n",
      "  defaultVisible?: boolean;\n  /** The show toggle's eye. \"slash\": a slash draws across it while the password shows. \"lids\": the lids shut with\n   *  lashes while it is hidden, and open, the pupil follows the caret. */\n  eye?: \"slash\" | \"lids\";\n",
    ],
    [
      "  defaultVisible = false,\n",
      "  defaultVisible = false,\n  eye = \"slash\",\n",
    ],
    [
      "  const [visible, setVisible] = useState(defaultVisible);\n",
      "  const [visible, setVisible] = useState(defaultVisible);\n  // Dots and letters resolve into each other when the toggle flips (from Arc's Password strength); not on first paint.\n  const shownOnce = useRef(visible);\n  useEffect(() => {\n    if (shownOnce.current === visible) return;\n    shownOnce.current = visible;\n    if (reduce || !inner.current) return;\n    const run = animate(inner.current, { opacity: [0.35, 1], filter: [\"blur(2px)\", \"blur(0px)\"] }, { duration: durations.base, ease: easings.out });\n    return () => run.stop();\n  }, [visible, reduce]);\n  // A new error shakes the field once.\n  const shake = useShake(error, reduce);\n",
    ],
    [
      "  const swap = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };\n",
      "",
    ],
    [
      "      <div\n",
      "      <motion.div\n        style={{ x: shake }}\n",
    ],
    [
      "          aria-label={visible ? \"Hide password\" : \"Show password\"}\n",
      "          // A pressed toggle keeps one name; aria-pressed says whether the password shows.\n          aria-label=\"Show password\"\n",
    ],
    [
      "          <AnimatePresence mode=\"popLayout\" initial={false}>\n            <motion.span key={visible ? \"hide\" : \"show\"} initial={swap} animate={{ opacity: 1, scale: 1 }} exit={swap} transition={spring} className=\"flex\">\n              {visible ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}\n            </motion.span>\n          </AnimatePresence>\n        </button>\n      </div>\n",
      "          {eye === \"lids\" ? <EyeLidsGlyph open={visible} reduce={reduce} input={inner} /> : <EyeSlashGlyph slashed={visible} reduce={reduce} />}\n        </button>\n      </motion.div>\n",
    ],
    [
      "              {level.label || <Minus size={16} strokeWidth={1.5} aria-label=\"None yet\" />}\n",
      "              {level.label ? <ActionSwapText text={level.label} /> : <Minus size={16} strokeWidth={1.5} aria-label=\"None yet\" />}\n",
    ],
    [
      "            {rules.map((r, i) => (\n              <li key={keyAt(rules.map((x) => x.label), i)} className={`flex items-center gap-2 text-caption leading-4 transition-colors ${results[i] ? \"text-ink\" : \"text-ink-muted\"}`}>\n                <span className={`flex size-4 shrink-0 ${results[i] ? \"text-positive-ink\" : \"text-ink-faint\"}`}>\n                  {results[i] ? <Check reduce={reduce} /> : <Minus size={16} strokeWidth={1.5} aria-hidden />}\n                </span>\n                <span>\n                  {r.label}\n                  <span className=\"sr-only\">{results[i] ? \", met\" : \", not met yet\"}</span>\n                </span>\n              </li>\n            ))}\n",
      "            {rules.map((r, i) => {\n              const left = current && !results[i] ? (r.remaining?.(current) ?? 0) : 0;\n              return (\n                <li key={keyAt(rules.map((x) => x.label), i)} className={`flex items-center gap-2 text-caption leading-4 transition-colors ${results[i] ? \"text-ink\" : \"text-ink-muted\"}`}>\n                  <span className={`flex size-4 shrink-0 ${results[i] ? \"text-positive-ink\" : \"text-ink-faint\"}`}>\n                    {results[i] ? <Check reduce={reduce} /> : <Minus size={16} strokeWidth={1.5} aria-hidden />}\n                  </span>\n                  <span>\n                    {r.label}\n                    <span className=\"sr-only\">{results[i] ? \", met\" : \", not met yet\"}</span>\n                  </span>\n                  {/* Characters still missing, counting down as you type (from Arc's Password strength). */}\n                  <AnimatePresence initial={false}>\n                    {left > 0 && (\n                      <motion.span\n                        key=\"left\"\n                        aria-hidden\n                        initial={{ opacity: 0 }}\n                        animate={{ opacity: 1 }}\n                        exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}\n                        className=\"ml-auto pl-2 tabular-nums text-ink-muted\"\n                      >\n                        <ActionSwapText text={`${left} more`} />\n                      </motion.span>\n                    )}\n                  </AnimatePresence>\n                </li>\n              );\n            })}\n",
    ],
  ],
  // From Arc's Theme switch and beUI's Theme toggle (the forms track): the one-button variant and the page transitions
  // (src/core/forms.tsx).
  "choice/theme-toggle.tsx": [
    [
      "import { animate, motion, useMotionValue, useTransform } from \"motion/react\";\n",
      "import { AnimatePresence, animate, motion, useMotionValue, useTransform } from \"motion/react\";\n",
    ],
    [
      "import { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\n",
      "import { useReduceMotion } from \"../../../../core/use-reduce-motion.js\";\nimport { springs } from \"../../../../core/motion.js\";\nimport { themeTransition, type ThemeTransitionEffect } from \"../../../../core/forms.js\";\nimport { IconButton } from \"../actions/icon-button.js\";\n",
    ],
    [
      "export type ThemeMode = \"light\" | \"dark\";\n",
      "export type ThemeMode = \"light\" | \"dark\";\n/** How the page changes theme: at once, a cross-fade, or a shaped wipe (see ThemeToggleProps.transition). */\nexport type ThemeToggleTransition = ThemeTransitionEffect;\nexport type ThemeToggleVariant = \"segmented\" | \"button\";\n",
    ],
    [
      "  onValueChange?: (mode: ThemeMode) => void;\n",
      "  onValueChange?: (mode: ThemeMode) => void;\n  /** Segmented: Light and Dark side by side with a sliding thumb. Button: one round button whose sun turns into the\n   *  moon, a toggle named \"Dark mode\" (`content` doesn't apply). */\n  variant?: ThemeToggleVariant;\n  /** How the whole page changes to the picked theme (View Transitions; at once where unsupported or with reduced\n   *  motion). \"reveal\": a circle grows from the toggle. \"eclipse\": the next theme's disc crosses the page. \"split\": it\n   *  opens from a seam down the middle. \"rise\": it rises from the bottom edge. \"fade\": a cross-fade. \"none\" (default).\n   *  Apply the theme synchronously in onValueChange, e.g. by setting state that toggles the `.dark` class. */\n  transition?: ThemeToggleTransition;\n",
    ],
    [
      "  /** Names the group (default \"Theme\"). */\n",
      "  /** Names the group (default \"Theme\"), or the button with variant=\"button\" (default \"Dark mode\"). */\n",
    ],
    [
      "  onValueChange,\n",
      "  onValueChange,\n  variant = \"segmented\",\n  transition = \"none\",\n",
    ],
    [
      "  const pick = (next: ThemeMode) => {\n    if (disabled || next === mode) return;\n    if (value === undefined) setOwn(next);\n    onValueChange?.(next);\n",
      "  const pick = (next: ThemeMode, from?: Element | null) => {\n    if (disabled || next === mode) return;\n    themeTransition(\n      () => {\n        if (value === undefined) setOwn(next);\n        onValueChange?.(next);\n      },\n      { effect: transition, from, forward: next === \"dark\", reduce },\n    );\n",
    ],
    [
      "    buttons.current[next === \"light\" ? 0 : 1]?.focus();\n    pick(next);\n",
      "    const target = buttons.current[next === \"light\" ? 0 : 1];\n    target?.focus();\n    pick(next, target);\n",
    ],
    [
      "  ];\n",
      "  ];\n\n  if (variant === \"button\") {\n    const dark = mode === \"dark\";\n    return (\n      <IconButton\n        variant=\"soft\"\n        aria-label={ariaLabel ?? `${darkLabel} mode`}\n        aria-labelledby={labelledBy}\n        aria-describedby={describedBy}\n        aria-pressed={dark}\n        disabled={disabled}\n        onClick={(e) => pick(dark ? \"light\" : \"dark\", e.currentTarget)}\n        className={className}\n      >\n        {/* Both glyphs turn the same way (clockwise into Dark, back out of it), so the swap reads as one turn. */}\n        <AnimatePresence initial={false} mode=\"popLayout\">\n          <motion.span\n            key={mode}\n            aria-hidden\n            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: dark ? -30 : 30, filter: \"blur(1px)\" }}\n            animate={{ opacity: 1, scale: 1, rotate: 0, filter: \"blur(0px)\" }}\n            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.7, rotate: dark ? 30 : -30, filter: \"blur(1px)\", transition: { duration: 0.15 } }}\n            transition={reduce ? { duration: 0.1 } : springs.snap}\n            className=\"grid place-items-center\"\n          >\n            {dark ? (darkIcon ?? <Moon size={16} strokeWidth={1.5} />) : (lightIcon ?? <Sun size={16} strokeWidth={1.5} />)}\n          </motion.span>\n        </AnimatePresence>\n      </IconButton>\n    );\n  }\n",
    ],
    [
      "            onClick={() => pick(s.mode)}\n",
      "            onClick={(e) => pick(s.mode, e.currentTarget)}\n",
    ],
  ],
  "text-entry/textarea.tsx": [
    ["    if (!el || !autoGrow) return;\n    el.style.height = \"auto\";\n    const cs = getComputedStyle(el);\n    const max = parseFloat(cs.lineHeight) * maxRows + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);\n    el.style.height = `${Math.min(el.scrollHeight, max)}px`;\n    el.style.overflowY = el.scrollHeight > max ? \"auto\" : \"hidden\";\n  }, [current, autoGrow, maxRows, rows]);\n", "    if (!el || !autoGrow) return;\n    const fit = () => {\n      el.style.height = \"auto\";\n      // Not laid out (a closed dialog, a hidden tab): it keeps its rows, and is measured when it shows.\n      if (!el.scrollHeight) return;\n      const cs = getComputedStyle(el);\n      const max = parseFloat(cs.lineHeight) * maxRows + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);\n      el.style.height = `${Math.min(el.scrollHeight, max)}px`;\n      el.style.overflowY = el.scrollHeight > max ? \"auto\" : \"hidden\";\n    };\n    fit();\n    if (typeof ResizeObserver === \"undefined\") return;\n    // A new width wraps the text differently. The height is ours, so only the width is worth a new measure.\n    let width = el.offsetWidth;\n    const watch = new ResizeObserver(() => {\n      if (el.offsetWidth === width) return;\n      width = el.offsetWidth;\n      fit();\n    });\n    watch.observe(el);\n    return () => watch.disconnect();\n  }, [current, autoGrow, maxRows, rows]);\n"],
  ],
};

/** Behaviour changes, added to the file's header so a reader of the source sees them. */
const NOTES = {
  "text-entry/textarea.tsx": "auto-grow measures again when the field is first shown or changes width, so it no longer shrinks to one line inside a closed dialog.",
  "overlays/popover.tsx":
    "with `portal`, the panel mounts in the open modal dialog that holds the trigger, so it stays clickable there, and the trigger's wrapper takes no box; `padding` and `anchor` props; with reduced motion it leaves at once.",
  "text-entry/search-input.tsx": "the Recent rows' remove control is pointer-only (accessibility fix, see the comment there).",
  "marketing/waitlist-form.tsx": "shareUrl defaults to an example.com placeholder.",
  "data-display/audio-player.tsx": "the timer-driven playhead never steps backwards (frame step clamped at 0).",
  "data-display/avatar.tsx": "initials use the hue's -ink token in both modes (contrast fix).",
  "data-display/avatar-stack.tsx": "initials use the hue's -ink token in both modes (contrast fix).",
  "choice/combobox.tsx": 'the "no matches" message follows the listbox instead of sitting inside it (accessibility fix).',
  "choice/filter-chips.tsx": "a space between the label and the count, so a chip's name reads \"Open 4\" (accessibility fix). `maxVisible` folds the rest behind a \"+N more\" chip that opens them in a cascade, while the row's height follows.",
  "text-entry/input.tsx": "the clear button catches pointers over 32 px, and a clearable search field hides the browser's own clear glyph.",
  "actions/button.tsx":
    "a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`; `ripple` spreads a soft ripple from where the pointer pressed; a label can truncate, and a screen-reader-only one adds no gap.",
  "actions/icon-button.tsx": "a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`.",
  "marketing/cta-banner.tsx":
    'a centered layout (`align="center"`) and fine print under the buttons (`note`), from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/cta-section/cta-section.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.',
  "choice/radio-group.tsx": "`columns` lays the options out in a grid, and `hideLabel` keeps the label for screen readers only. A \"tiles\" layout (cards in a grid, the meta under the text), a `glide` ring that springs from card to card, and per-option `icon` and `disabledReason`.",
  "navigation/tabs.tsx": "the panel is a Tab stop only while nothing in it can take focus (accessibility fix, WAI-ARIA APG).",
  "ai-agents/approval-request.tsx": "the buttons wrap on a narrow card, the approvals on the right (reflow fix at 320 px).",
  "navigation/pagination.tsx": "below 21rem only the ends and the current page show (reflow fix at 320 px).",
  "charts/compare-bars.tsx": "the cards' minimum widths never exceed the container, and the header and total rows wrap (reflow fix at 320 px).",
  "marketing/newsletter-signup.tsx":
    "`issues` puts a stack of past issues in a tray at the top of the card; on success the upcoming issue, addressed to the reader, lands on the front (with reduced motion it only fades in).",
  "marketing/stats-band.tsx":
    "a stat's `visual` draws a small chart under its number (a trend, an uptime strip, a histogram or a dotted world) once it starts counting, tinted with the data colour on hover.",
  "ai-chat/generation-progress.tsx": "with reduced motion the header's buttons leave at once, like the output panel (accessibility fix: no stale aria-controls). `AiSparkle`, the AI mark, is exported.",
  "navigation/accordion.tsx": "a \"split\" variant: rows joined in one card, where an open item springs out into a card of its own.",
  "text-entry/password-input.tsx": "the show toggle keeps one name and says with aria-pressed whether the password shows (accessibility fix); `eye` picks a slash that draws across it or lids that shut; dots and letters resolve into each other on a toggle; a new error shakes the field once; a rule can count what it still needs (`remaining`); the strength word morphs.",
  "choice/theme-toggle.tsx": "a \"button\" variant, one icon button that turns between Sun and Moon; `transition` repaints the page with a reveal, eclipse, split or rise on the View Transitions API, and applies the change at once without it or with reduced motion.",
  "feedback/status-icon.tsx":
    'sync states from beUI\'s status icon ("idle", "syncing", "success", "warning", "error") that morph into each other: the arc spins and breathes while syncing, then closes into a filled ring whose check, "!" or cross draws in. They fill in the -ink status colours, so the marks keep AA contrast.',
  "feedback/badge.tsx":
    "from beUI's animated badge, `statusIcon` (each tone's own icon, which rolls in when the tone changes), `loading` (a spinning loader) and `pulse` (a halo that breathes behind the dot or icon, never under the label).",
};

/** Other sources a file takes code from, named in its header under the UI Stacks line. */
/** Per-file edits that let a theme draw its own material on Porcelain's components (src/core/skin.tsx): Liquid Glass
 * wears these modules, and its GlassSurfaces skin puts WebGL glass in Button, Icon button and Popover. Applied after
 * OVERRIDES, the same way. Card, Dialog and Dropdown menu take the same hook, but they come from beUI and Arc, not
 * from this port, so their edits live in the files themselves. */
const SKIN_OVERRIDES = {
  "actions/button.tsx": [
    ['import { useRipples } from "../../../../core/buttons.js";', 'import { useRipples } from "../../../../core/buttons.js";\nimport { useSkin } from "../../../../core/skin.js";'],
    [
      "  const reduce = useReduceMotion();\n  const [ripples",
      '  const reduce = useReduceMotion();\n  // A theme that draws its material (Liquid Glass) puts it here; it then answers the press itself.\n  const skin = useSkin("button", variant, disabled);\n  const [ripples',
    ],
    ["      {...rest}\n      type={type}", "      {...rest}\n      {...skin?.host}\n      type={type}"],
    ["whileTap={reduce ? undefined :", "whileTap={reduce || skin ? undefined :"],
    ["    >\n      {ripples.length > 0 && (", "    >\n      {skin?.layer}\n      {ripples.length > 0 && ("],
  ],
  "actions/icon-button.tsx": [
    ['import { springs } from "../../../../core/motion.js";', 'import { springs } from "../../../../core/motion.js";\nimport { useSkin } from "../../../../core/skin.js";'],
    [
      "  const reduce = useReduceMotion();\n  const s = SIZES[size];",
      '  const reduce = useReduceMotion();\n  // A theme that draws its material (Liquid Glass) puts it here; it then answers the press itself.\n  const skin = useSkin("icon-button", variant, disabled);\n  const s = SIZES[size];',
    ],
    ["      {...rest}\n      type={type}", "      {...rest}\n      {...skin?.host}\n      type={type}"],
    ["whileTap={reduce ? undefined :", "whileTap={reduce || skin ? undefined :"],
    ["    >\n      {children}\n      <AnimatePresence initial={false}>", "    >\n      {skin?.layer}\n      {children}\n      <AnimatePresence initial={false}>"],
  ],
  "overlays/popover.tsx": [
    ["  useId,\n  useRef,", "  useId,\n  useLayoutEffect,\n  useRef,"],
    ['import { springs } from "../../../../core/motion.js";', 'import { springs } from "../../../../core/motion.js";\nimport { useSkin } from "../../../../core/skin.js";'],
    ["    <svg\n      aria-hidden\n      width=\"16\"", "    <svg\n      aria-hidden\n      data-popover-arrow=\"\"\n      width=\"16\""],
    [
      "  const api: PopoverApi = { close: () => close(true) };\n",
      '  const api: PopoverApi = { close: () => close(true) };\n  // A theme that draws its material (Liquid Glass) puts it in the panel, and hears when the panel moves.\n  const skin = useSkin("popover", "panel");\n  const moved = skin?.moved;\n  useLayoutEffect(() => {\n    if (moved && panel.current) moved(panel.current);\n  }, [moved, pos.left, pos.y, pos.side]);\n',
    ],
    ["          <motion.div\n            ref={panelRef}", "          <motion.div\n            {...skin?.host}\n            ref={panelRef}"],
    ["            transition={spring}\n            style={{ width,", "            transition={spring}\n            onAnimationStart={moved && (() => panel.current && moved(panel.current))}\n            style={{ width,"],
    ["          >\n            {arrow && <Arrow", "          >\n            {skin?.layer}\n            {arrow && <Arrow"],
  ],
};

const ALSO_FROM = {
  "marketing/newsletter-signup.tsx": "Arc (https://github.com/kuratlielia/uiarc), registry/blocks/newsletter-signup/newsletter-signup.tsx @ 8302b52 (the stack of past issues). Copyright (c) 2026 Elia Kuratli.",
  "marketing/stats-band.tsx": "Arc (https://github.com/kuratlielia/uiarc), registry/blocks/stats-band/stats-band.tsx and stats-band-world.ts @ 8302b52 (the visuals under each figure). Copyright (c) 2026 Elia Kuratli.",
  "actions/button.tsx": "beUI (https://github.com/starc007/ui-components), components/motion/button/base.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.",
  "navigation/accordion.tsx": "beUI (https://github.com/starc007/ui-components), components/motion/bouncy-accordion.tsx @ 76c1804 (the split variant). Copyright (c) 2026 Saurabh Chauhan.",
  "choice/radio-group.tsx": "Arc (https://github.com/kuratlielia/uiarc), registry/components/radio-cards/radio-cards.tsx @ 8302b52\n * (tiles and the gliding ring). Copyright (c) 2026 Elia Kuratli.",
  "choice/filter-chips.tsx": "Arc (https://github.com/kuratlielia/uiarc), registry/components/chip-group/chip-group.tsx @ 8302b52 (the\n * \"+N more\" fold). Copyright (c) 2026 Elia Kuratli.",
  "text-entry/password-input.tsx": "Arc (https://github.com/kuratlielia/uiarc), registry/components/password-strength/password-strength.tsx @\n * 8302b52. Copyright (c) 2026 Elia Kuratli.\n * Also from beUI (https://github.com/starc007/ui-components), components/motion/password-reveal.tsx @ 76c1804 (the\n * lids). Copyright (c) 2026 Saurabh Chauhan.",
  "choice/theme-toggle.tsx": "Arc (https://github.com/kuratlielia/uiarc), registry/components/theme-switch/theme-switch.tsx @ 8302b52\n * (the button; eclipse, split and rise rebuilt from their descriptions). Copyright (c) 2026 Elia Kuratli.\n * Also from beUI (https://github.com/starc007/ui-components), components/motion/theme-toggle.tsx @ 76c1804 (the\n * reveal). Copyright (c) 2026 Saurabh Chauhan.",
  "feedback/status-icon.tsx": "beUI (https://github.com/starc007/ui-components), components/motion/status-icon.tsx @ 76c1804.\n * Copyright (c) 2026 Saurabh Chauhan.",
  "feedback/badge.tsx": "beUI (https://github.com/starc007/ui-components), components/motion/animated-badge.tsx @ 76c1804.\n * Copyright (c) 2026 Saurabh Chauhan.",
};

/* ------------------------------------------------------------------------------------------------ */
/* Helpers                                                                                          */
/* ------------------------------------------------------------------------------------------------ */

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const byLength = (a, b) => b.length - a.length;
const count = (s, re) => (s.match(re) || []).length;

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

/** Remove names from `import { ... } from "<module>"` when they are no longer referenced. */
function pruneImport(code, module, names) {
  const re = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*"${esc(module)}";\\n?`);
  const m = code.match(re);
  if (!m) return code;
  const body = code.replace(m[0], "");
  const specs = m[1].split(",").map((s) => s.trim()).filter(Boolean);
  const kept = specs.filter((spec) => {
    const local = spec.replace(/^type\s+/, "").split(/\s+as\s+/).pop();
    return !names.includes(local) || new RegExp(`\\b${esc(local)}\\b`).test(body);
  });
  if (kept.length === specs.length) return code;
  if (kept.length === 0) return code.replace(m[0], "");
  return code.replace(m[0], `import { ${kept.join(", ")} } from "${module}";\n`);
}

function addImport(code, line) {
  // After the last top-level import statement.
  const imports = [...code.matchAll(/^import[\s\S]*?from\s*"[^"]+";$/gm)];
  const last = imports[imports.length - 1];
  const at = last ? last.index + last[0].length : code.indexOf("\n") + 1;
  return `${code.slice(0, at)}\n${line}${code.slice(at)}`;
}

/* ------------------------------------------------------------------------------------------------ */
/* Transform                                                                                        */
/* ------------------------------------------------------------------------------------------------ */

/** The local `useReduce` hook upstream repeats in each file, with the doc comment right above it if present. */
const REDUCE_FN = /(\/\*\*(?:(?!\*\/)[\s\S])*?Reduced motion(?:(?!\*\/)[\s\S])*?\*\/\n)?function useReduce\(\) \{\n([\s\S]*?)\n\}\n/;
/** Its two known bodies (whitespace removed): system setting only, and system setting or MotionConfig. */
const REDUCE_BODIES = new Set([
  "constprefers=useReducedMotion();consthydrated=useSyncExternalStore(noSubscribe,()=>true,()=>false);returnhydrated&&Boolean(prefers);",
  "constprefers=useReducedMotion();constforced=useReducedMotionConfig();consthydrated=useSyncExternalStore(noSubscribe,()=>true,()=>false);returnhydrated&&Boolean(prefers||forced);",
]);

function transform(code, rel) {
  const stats = { reduceHook: false, springs: 0, vars: 0, classes: 0, arbitrary: 0, radii: 0, fonts: 0, neutrals: 0, overrides: 0, fontNotes: [] };

  if (!code.startsWith('"use client";')) throw new Error(`${rel}: expected "use client" first`);

  // 1. Shared reduced-motion hook. Only the two known shapes of the local hook are replaced.
  const fn = code.match(REDUCE_FN);
  if (fn && REDUCE_BODIES.has(fn[2].replace(/\s+/g, "").replace(/,\)/g, ")"))) {
    code = code.replace(fn[0], "");
    // Drop the no-op subscriber (and its orphaned comment) unless the file uses it elsewhere.
    if (count(code, /\bnoSubscribe\b/g) === 1) code = code.replace(/(\/\*\* Reduced motion[^\n]*\*\/\n)?const noSubscribe = \(\) => \(\) => \{\};\n/, "");
    code = code.replace(/\buseReduce\(\)/g, "useReduceMotion()");
    code = pruneImport(code, "motion/react", ["useReducedMotion", "useReducedMotionConfig"]);
    code = pruneImport(code, "react", ["useSyncExternalStore"]);
    code = addImport(code, 'import { useReduceMotion } from "../../../../core/use-reduce-motion.js";');
    stats.reduceHook = true;
  }

  // 2. Springs -> motion tokens.
  code = code.replace(/\{\s*type:\s*"spring",\s*stiffness:\s*(\d+),\s*damping:\s*(\d+)\s*\}( as const)?/g, (m, k, d) => {
    const name = SPRINGS[`${k}/${d}`];
    if (!name) return m;
    stats.springs++;
    return `springs.${name}`;
  });
  if (stats.springs) code = addImport(code, 'import { springs } from "../../../../core/motion.js";');

  // 3. Raw CSS variables: --x -> --kiln-y.
  const varMap = { ...Object.fromEntries(Object.entries(COLOR).map(([k, v]) => [k, v])), ...OTHER_VARS };
  const varRe = new RegExp(`--(${Object.keys(varMap).sort(byLength).map(esc).join("|")})(?![\\w-])`, "g");
  code = code.replace(varRe, (_, name) => {
    stats.vars++;
    return `--kiln-${varMap[name]}`;
  });
  // Fallbacks that are always defined in Kiln.
  code = code
    .replace(/var\(--kiln-viz-1,\s*var\(--kiln-signal\)\)/g, "var(--kiln-viz-1)")
    .replace(/var\(--kiln-viz-2,\s*#697385\)/g, "var(--kiln-viz-2)")
    .replace(/var\(--kiln-viz-3,\s*var\(--kiln-rail\)\)/g, "var(--kiln-viz-3)");

  // 3b. Variable names built at runtime from a token, e.g. `var(${token}-soft)` in Badge and `var(${hue}-text)` in
  //     Avatar. The token is already a Kiln name (--kiln-signal), so the suffix must follow Kiln too.
  code = code.replace(/var\(\$\{(\w+)\}-(soft|text)\)/g, (_, name, suffix) => {
    stats.vars++;
    return `var(\${${name}}-${suffix === "soft" ? "wash" : "ink"})`;
  });

  // 4. Theme utilities: text-fg -> text-ink, bg-select-soft -> bg-signal-wash ...
  const prefixRe = COLOR_PREFIXES.slice().sort(byLength).map(esc).join("|");
  const names = Object.keys(COLOR).sort(byLength).map(esc).join("|");
  const classRe = new RegExp(`(^|[\\s"'\`:!(])(-?)(${prefixRe})-(${names})(?=$|[\\s"'\`/!)\\]}])`, "gm");
  code = code.replace(classRe, (_, pre, neg, prefix, name) => {
    stats.classes++;
    return `${pre}${neg}${prefix}-${COLOR[name]}`;
  });

  // 5. Arbitrary values that now point at a Kiln token become theme utilities.
  const arbColor = new RegExp(`(^|[\\s"'\`:!(])(${prefixRe})-\\[(?:color:)?var\\(--kiln-([a-z0-9-]+)\\)\\]`, "gm");
  code = code.replace(arbColor, (m, pre, prefix, token) => {
    if (prefix === "shadow" && SHADOW_UTILITIES.has(token)) {
      stats.arbitrary++;
      return `${pre}${token}`;
    }
    if (prefix !== "shadow" && KILN_COLORS.has(token)) {
      stats.arbitrary++;
      return `${pre}${prefix}-${token}`;
    }
    return m;
  });

  // 6. Radii.
  code = code.replace(/\brounded(-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?-\[(\d+)px\]/g, (m, side = "", px) => {
    const name = RADIUS[px];
    if (!name) return m;
    stats.radii++;
    return `rounded${side}-${name}`;
  });

  // 7. Font sizes.
  code = code.replace(/(^|[\s"'`:!(])text-\[(\d+)px\]/gm, (m, pre, px) => {
    const name = FONT_PX[px];
    if (!name) return m;
    stats.fonts++;
    return `${pre}text-${name}`;
  });
  code = code
    .split("\n")
    .map((line, i) =>
      line.replace(/(^|[\s"'`:!(])text-(xs|sm|base)(?=$|[\s"'`!)\]}])/g, (_, pre, size) => {
        const [name, lh] = FONT_NAMED[size];
        stats.fonts++;
        if (/\bleading-/.test(line)) return `${pre}text-${name}`;
        stats.fontNotes.push(`line ${i + 1}: text-${size} -> text-${name}/${lh} (kept Tailwind's line height)`);
        return `${pre}text-${name}/${lh}`;
      }),
    )
    .join("\n");

  // 7b. Black and white at an alpha, in shadows, edges and sheens, become Kiln's shade and glint tokens, so a theme
  //     can tint them: rgb(0_0_0/0.08) -> color-mix(in_srgb,var(--kiln-shade)_8%,transparent).
  code = code.replace(/rgb\((0_0_0|255_255_255)\/(0?\.\d+)\)/g, (_, rgb, alpha) => {
    stats.neutrals++;
    const token = rgb === "0_0_0" ? "shade" : "glint";
    return `color-mix(in_srgb,var(--kiln-${token})_${Math.round(Number(alpha) * 1000) / 10}%,transparent)`;
  });

  // 8. Per-file overrides.
  for (const [from, to] of [...(OVERRIDES[rel] ?? []), ...(SKIN_OVERRIDES[rel] ?? [])]) {
    if (!code.includes(from)) throw new Error(`${rel}: override not found: ${from}`);
    code = code.split(from).join(to);
    stats.overrides++;
  }

  // 9. Attribution header.
  const title = basename(rel, ".tsx")
    .split("-")
    .map((w, i) => (i ? w : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
  // A legal comment (/*!) above the directive survives compilers and minifiers; comments may precede "use client".
  const header = `/*!
 * Kiln · Porcelain · ${title}
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/${rel} @ ${commit}.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.${ALSO_FROM[rel] ? `\n * Also from ${ALSO_FROM[rel]}` : ""}
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.${NOTES[rel] ? `\n${wrapNote(NOTES[rel])}` : ""}
 */
`;
  code = header + code.replace(/\n{3,}/g, "\n\n");

  return { code, stats };
}

/** A NOTES entry as header lines of at most 120 characters, starting "Also:". */
function wrapNote(note, width = 120) {
  const lines = [" * Also:"];
  // A number keeps its unit on the same line ("320 px").
  for (const word of note.split(/ (?!px\b)/)) {
    if (`${lines.at(-1)} ${word}`.length > width) lines.push(" *");
    lines[lines.length - 1] += ` ${word}`;
  }
  return lines.join("\n");
}

/* ------------------------------------------------------------------------------------------------ */
/* Leftover check                                                                                   */
/* ------------------------------------------------------------------------------------------------ */

function leftovers(code) {
  const found = [];
  const oldVars = new RegExp(`var\\(--(${[...Object.keys(COLOR), ...Object.keys(OTHER_VARS)].sort(byLength).map(esc).join("|")})(?![\\w-])`, "g");
  for (const m of code.matchAll(oldVars)) found.push(m[0]);
  const prefixRe = COLOR_PREFIXES.slice().sort(byLength).map(esc).join("|");
  const oldClasses = new RegExp(`(?:^|[\\s"'\`:!(])(?:${prefixRe})-(?:${Object.keys(COLOR).sort(byLength).map(esc).join("|")})(?=$|[\\s"'\`/!)\\]}])`, "gm");
  for (const m of code.matchAll(oldClasses)) found.push(m[0].trim());
  for (const m of code.matchAll(/var\(\$\{\w+\}-(?:soft|text)\)/g)) found.push(m[0]);
  // Upstream names belong in the attribution header only.
  const body = code.slice(code.indexOf("*/") + 2);
  for (const m of body.matchAll(/uistacks|UI Stacks|\bStacks (?:Shop|CRM)\b/gi)) found.push(m[0]);
  return found;
}

/* ------------------------------------------------------------------------------------------------ */
/* Run                                                                                              */
/* ------------------------------------------------------------------------------------------------ */

for (const rel of Object.keys(REWRITTEN)) {
  if (!existsSync(join(KIT, rel))) throw new Error(`${rel} is in REWRITTEN, but Kiln's copy is missing from ${relative(ROOT, KIT)}.`);
  if (!existsSync(join(SRC, rel))) console.warn(`${rel} is in REWRITTEN, but upstream no longer has it.`);
}
const files = walk(SRC)
  .sort()
  .filter((file) => !Object.hasOwn(REWRITTEN, relative(SRC, file)) && !Object.hasOwn(REMOVED, relative(SRC, file)));
// Clear out the previous UI Stacks port only. Components from other sources, named in their headers, and the ones
// Kiln has rewritten stay.
const fromUiStacks = (file) => /^\/\*![\s\S]*?Ported from UI Stacks \(/.test(readFileSync(file, "utf8").slice(0, 800));
if (existsSync(OUT)) for (const file of walk(OUT)) if (!Object.hasOwn(REWRITTEN, relative(OUT, file)) && fromUiStacks(file)) rmSync(file);
const rows = [];
let failed = false;

for (const file of files) {
  const rel = relative(SRC, file);
  const { code, stats } = transform(readFileSync(file, "utf8"), rel);
  const left = leftovers(code);
  if (left.length) {
    failed = true;
    console.error(`${rel}: old tokens left: ${[...new Set(left)].join(", ")}`);
  }
  const hex = [...new Set(code.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || [])];
  const dest = join(OUT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, code);
  rows.push({ rel, stats, hex });
}

// Barrel. When two files export the same name, the file named after it keeps it (rolling-number.tsx owns
// RollingNumber); the other file is re-exported by explicit name without it, and stays reachable by deep import.
const pascal = (rel) => basename(rel, ".tsx").split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const exportsOf = (rel) =>
  [...readFileSync(join(existsSync(join(OUT, rel)) ? OUT : KIT, rel), "utf8").matchAll(/^export\s+(?:declare\s+)?(type|interface|function|const|class|enum)\s+([A-Za-z0-9_$]+)/gm)].map((m) => ({
    name: m[2],
    type: m[1] === "type" || m[1] === "interface",
  }));
const owners = new Map();
// Rewritten components still own their names (quantity-stepper.tsx's RollingNumber yields to rolling-number.tsx).
for (const rel of [...rows.map((row) => row.rel), ...Object.keys(REWRITTEN)]) for (const { name } of exportsOf(rel)) owners.set(name, [...(owners.get(name) ?? []), rel]);
const collisions = [];
const barrelLines = rows.map(({ rel }) => {
  const spec = `./${rel.replace(/\.tsx$/, ".js")}`;
  const names = exportsOf(rel);
  const dropped = names.filter(({ name }) => {
    const files = owners.get(name);
    if (files.length < 2) return false;
    const owner = files.find((f) => name === pascal(f) || name.startsWith(pascal(f))) ?? files[0];
    return owner !== rel;
  });
  if (!dropped.length) return `export * from "${spec}";`;
  collisions.push(`\`${rel}\`: ${dropped.map((d) => d.name).join(", ")}`);
  const kept = names.filter((n) => !dropped.includes(n));
  return `export { ${kept.map((n) => (n.type ? `type ${n.name}` : n.name)).join(", ")} } from "${spec}";`;
});
// The barrel also lists components from other sources: keep their lines, replace the UI Stacks ones.
const specOf = (line) => line.match(/from\s+"([^"]+)"/)?.[1] ?? "";
const ours = new Set(rows.map(({ rel }) => `./${rel.replace(/\.tsx$/, ".js")}`));
const barrel = join(OUT, "index.ts");
const others = existsSync(barrel) ? readFileSync(barrel, "utf8").split("\n").filter((l) => l.startsWith("export") && !ours.has(specOf(l)) && existsSync(join(OUT, specOf(l).replace(/\.js$/, ".tsx")))) : [];
// A rewritten component keeps its line; it gets one if the barrel had lost it.
const kept = new Set(others.map(specOf));
if (!outArg) for (const rel of Object.keys(REWRITTEN)) {
  const spec = `./${rel.replace(/\.tsx$/, ".js")}`;
  if (!kept.has(spec)) others.push(`export * from "${spec}";`);
}
writeFileSync(
  barrel,
  `// Every Porcelain component, one module each, so bundlers can drop what you don't import. Add a line for each new\n// module. scripts/port-uistacks.mjs rewrites only the lines of the components it ports.\n${[...barrelLines, ...others].sort((a, b) => specOf(a).localeCompare(specOf(b))).join("\n")}\n`,
);

const total = (k) => rows.reduce((n, r) => n + (typeof r.stats[k] === "number" ? r.stats[k] : r.stats[k] ? 1 : 0), 0);
const md = `# Port report

Generated by \`scripts/port-uistacks.mjs\` from [UI Stacks](https://github.com/nazmijavier/uistacks) \`components/\` at commit \`${commit}\` (MIT).
${rows.length} components ported into \`packages/kiln/src/themes/${THEME}/components\`: the Porcelain theme.
${Object.keys(REWRITTEN).length === 1 ? "One more was ported once and has" : `${Object.keys(REWRITTEN).length} more were ported once and have`} since been rewritten for Kiln (listed at the end).

This is a record of the port. The components have been edited by hand since, so the script writes a new port to a folder
of its own (\`--out\`), to compare with Kiln's copies, and touches the kit only when told to (\`--overwrite\`).

| | Count |
| --- | --- |
| Files using the shared reduced-motion hook | ${total("reduceHook")} |
| Inline springs replaced by motion tokens | ${total("springs")} |
| CSS variables renamed to \`--kiln-*\` | ${total("vars")} |
| Theme utilities renamed | ${total("classes")} |
| Arbitrary \`[var(--…)]\` values turned into theme utilities | ${total("arbitrary")} |
| Radii mapped to radius tokens | ${total("radii")} |
| Font sizes mapped to type tokens | ${total("fonts")} |
| Black and white shadows and sheens mapped to \`--kiln-shade\` and \`--kiln-glint\` | ${total("neutrals")} |
| Per-file edits (colours, upstream names, fixes) | ${total("overrides")} |

## Files

| File | Vars | Classes | Arbitrary | Radii | Fonts | Springs | Hook | Edits | Hex left (intentional) |
| --- | --: | --: | --: | --: | --: | --: | :-: | --: | --- |
${rows
  .map(
    ({ rel, stats: s, hex }) =>
      `| \`${rel}\` | ${s.vars} | ${s.classes} | ${s.arbitrary} | ${s.radii} | ${s.fonts} | ${s.springs} | ${s.reduceHook ? "yes" : ""} | ${s.overrides} | ${hex.join(" ")} |`,
  )
  .join("\n")}

## Behaviour changes

${Object.entries(NOTES)
  .map(([rel, note]) => `- \`${rel}\`: ${note}`)
  .join("\n")}
- \`feedback/badge.tsx\`, \`data-display/avatar.tsx\`, \`data-display/avatar-stack.tsx\`: token names built at runtime
  (\`var(\${token}-soft)\`, \`var(\${hue}-text)\`) follow Kiln's names (\`-wash\`, \`-ink\`). Without this, soft badges lost
  their fill and avatar letters lost their hue.

## Notes

- Hex values that remain are deliberate: flag artwork in the phone and currency inputs, white glyphs on
  coloured icons, \`#000\` in mask gradients, and the always-white logo tile in Brand mark.
- Files without the shared hook either do not animate with Motion (Brand mark, Confetti) or read
  \`useReducedMotion\` from Motion directly, as upstream does (Feature tabs, Stats band, Sticky signup,
  Testimonial wall, Waitlist form).
${collisions.map((c) => `- Left out of the barrel because another file owns the name (deep import still works): ${c}`).join("\n")}
${rows
  .filter((r) => r.stats.fontNotes.length)
  .map((r) => r.stats.fontNotes.map((n) => `- \`${r.rel}\` ${n}`).join("\n"))
  .join("\n")}

## Rewritten for Kiln

These began as ports and have since been rewritten by hand. The port does not regenerate or delete them, and keeps
their line in the barrel. Each keeps its attribution header ("Based on UI Stacks").

${Object.entries(REWRITTEN)
  .map(([rel, why]) => `- \`${rel}\`: ${why}`)
  .join("\n")}

## Folded into another component

The port skips these upstream components: Kiln folded them into another.

${Object.entries(REMOVED)
  .map(([rel, into]) => `- \`${rel}\`: ${into}`)
  .join("\n")}
`;
writeFileSync(REPORT, md);

console.log(`Ported ${rows.length} components from ${commit} into ${relative(ROOT, OUT)}; report: ${relative(ROOT, REPORT)}`);
if (failed) {
  console.error("Old tokens remain; fix the maps above.");
  process.exit(1);
}
