#!/usr/bin/env node
/**
 * Port the MIT-licensed UI Stacks free components into Kiln, as the Porcelain theme
 * (packages/kiln/src/themes/porcelain/components).
 *
 *   git clone https://github.com/nazmijavier/uistacks ../uistacks
 *   node scripts/port-uistacks.mjs --from ../uistacks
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
 *      explained where it is listed, and named in the file's header (NOTES).
 * It then writes the barrel file and docs/port-report.md, and fails if any old token or upstream name survives
 * outside the attribution header.
 *
 * A component that also folds in another MIT library's work names it in its header (ALSO_FROM); that work arrives
 * through OVERRIDES like any other edit.
 *
 * Components Kiln has since rewritten are listed in REWRITTEN. The port skips them: it neither regenerates nor deletes
 * them, keeps their line in the barrel, and lists them in the report with the reason.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const THEME = "porcelain";
const OUT = join(ROOT, `packages/kiln/src/themes/${THEME}/components`);
const REPORT = join(ROOT, "docs/port-report.md");

const args = process.argv.slice(2);
const fromArg = args[args.indexOf("--from") + 1];
if (!args.includes("--from") || !fromArg) {
  console.error("Usage: node scripts/port-uistacks.mjs --from <path to a uistacks checkout>");
  process.exit(1);
}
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
  "choice/filter-chips.tsx": [["            <span>{o.label}</span>\n            {o.count !== undefined && (", '            <span>{o.label}</span>{" "}\n            {o.count !== undefined && (']],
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
  "marketing/cta-banner.tsx": [["dark:text-[color-mix(in_srgb,var(--kiln-glint)_85%,transparent)]", "dark:text-[color-mix(in_srgb,var(--kiln-ink)_85%,transparent)]"]],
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
  "charts/donut-chart.tsx": [
    ['"Stacks Shop · October"', '"Online store · October"'],
    // Escape fix: Escape clears the highlight only when there is one, and then cancels the key's default. Inside an
    // open modal dialog, an uncancelled Escape is the browser's close request, so the dialog would close too
    // (apps/playground/test/layers-in-modals.test.tsx).
    ['} else if (e.key === "Escape") {\n      setPin(null);', '} else if (e.key === "Escape" && (active !== null || pinned !== null)) {\n      e.preventDefault();\n      setPin(null);'],
  ],
  "charts/ring-stats.tsx": [['"Nov 9 – 15 · Stacks CRM"', '"Nov 9 – 15 · Sales team"']],
  "marketing/metric-strip.tsx": [['"UI Stacks in numbers"', '"The product in numbers"']],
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
  "charts/grouped-bar.tsx": [
    [
      'const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-ink-faint)", "var(--kiln-rail-strong)"];',
      'const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];',
    ],
    ["Defaults to the kit's series order: series-1, series-3, series-4.", "Defaults to Kiln's data colours, viz-1 to viz-5, in order."],
    ["// The kit's chart series: color/series-1, series-3, series-4, then neutrals.", "// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5)."],
    // Escape fix (as in donut-chart).
    ['} else if (e.key === "Escape") {\n      setActive(null);', '} else if (e.key === "Escape" && active !== null) {\n      e.preventDefault();\n      setActive(null);'],
  ],
};

/** Behaviour changes, added to the file's header so a reader of the source sees them. */
const NOTES = {
  "overlays/popover.tsx":
    "with `portal`, the panel mounts in the open modal dialog that holds the trigger, so it stays clickable there, and the trigger's wrapper takes no box; `padding` and `anchor` props; with reduced motion it leaves at once.",
  "text-entry/search-input.tsx": "the Recent rows' remove control is pointer-only (accessibility fix, see the comment there).",
  "marketing/waitlist-form.tsx": "shareUrl defaults to an example.com placeholder.",
  "data-display/audio-player.tsx": "the timer-driven playhead never steps backwards (frame step clamped at 0).",
  "data-display/avatar.tsx": "initials use the hue's -ink token in both modes (contrast fix).",
  "data-display/avatar-stack.tsx": "initials use the hue's -ink token in both modes (contrast fix).",
  "choice/combobox.tsx": 'the "no matches" message follows the listbox instead of sitting inside it (accessibility fix).',
  "choice/filter-chips.tsx": 'a space between the label and the count, so a chip\'s name reads "Open 4" (accessibility fix).',
  "text-entry/input.tsx": "the clear button catches pointers over 32 px, and a clearable search field hides the browser's own clear glyph.",
  "actions/button.tsx": "a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`.",
  "actions/icon-button.tsx": "a position utility in `className` (absolute, fixed or sticky) replaces the button's own `relative`.",
  "choice/radio-group.tsx": "`columns` lays the options out in a grid, and `hideLabel` keeps the label for screen readers only.",
  "navigation/tabs.tsx": "the panel is a Tab stop only while nothing in it can take focus (accessibility fix, WAI-ARIA APG).",
  "ai-agents/approval-request.tsx": "the buttons wrap on a narrow card, the approvals on the right (reflow fix at 320 px).",
  "navigation/pagination.tsx": "below 21rem only the ends and the current page show (reflow fix at 320 px).",
  "charts/compare-bars.tsx": "the cards' minimum widths never exceed the container, and the header and total rows wrap (reflow fix at 320 px).",
  "ai-chat/generation-progress.tsx": "with reduced motion the header's buttons leave at once, like the output panel (accessibility fix: no stale aria-controls). `AiSparkle`, the AI mark, is exported.",
  "charts/donut-chart.tsx": "Escape clears a highlight and is then used up, so a dialog around the chart stays open.",
  "charts/grouped-bar.tsx": "Escape clears a highlight and is then used up, so a dialog around the chart stays open.",
  "feedback/status-icon.tsx":
    'sync states from beUI\'s status icon ("idle", "syncing", "success", "warning", "error") that morph into each other: the arc spins and breathes while syncing, then closes into a filled ring whose check, "!" or cross draws in. They fill in the -ink status colours, so the marks keep AA contrast.',
  "feedback/badge.tsx":
    "from beUI's animated badge, `statusIcon` (each tone's own icon, which rolls in when the tone changes), `loading` (a spinning loader) and `pulse` (a halo that breathes behind the dot or icon, never under the label).",
};

/** Second sources folded into a ported file, named in its header under the UI Stacks notice, one header line each. */
const ALSO_FROM = {
  "feedback/status-icon.tsx": ["Also from beUI (https://github.com/starc007/ui-components), components/motion/status-icon.tsx @ 76c1804.", "Copyright (c) 2026 Saurabh Chauhan."],
  "feedback/badge.tsx": ["Also from beUI (https://github.com/starc007/ui-components), components/motion/animated-badge.tsx @ 76c1804.", "Copyright (c) 2026 Saurabh Chauhan."],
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
  for (const [from, to] of OVERRIDES[rel] ?? []) {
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
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.${(ALSO_FROM[rel] ?? []).map((line) => `\n * ${line}`).join("")}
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
  if (!existsSync(join(OUT, rel))) throw new Error(`${rel} is in REWRITTEN, but Kiln's copy is missing from ${relative(ROOT, OUT)}.`);
  if (!existsSync(join(SRC, rel))) console.warn(`${rel} is in REWRITTEN, but upstream no longer has it.`);
}
const files = walk(SRC)
  .sort()
  .filter((file) => !Object.hasOwn(REWRITTEN, relative(SRC, file)));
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
  [...readFileSync(join(OUT, rel), "utf8").matchAll(/^export\s+(?:declare\s+)?(type|interface|function|const|class|enum)\s+([A-Za-z0-9_$]+)/gm)].map((m) => ({
    name: m[2],
    type: m[1] === "type" || m[1] === "interface",
  }));
const owners = new Map();
for (const { rel } of rows) for (const { name } of exportsOf(rel)) owners.set(name, [...(owners.get(name) ?? []), rel]);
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
for (const rel of Object.keys(REWRITTEN)) {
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
`;
writeFileSync(REPORT, md);

console.log(`Ported ${rows.length} components from ${commit} into ${relative(ROOT, OUT)}; report: ${relative(ROOT, REPORT)}`);
if (failed) {
  console.error("Old tokens remain; fix the maps above.");
  process.exit(1);
}
