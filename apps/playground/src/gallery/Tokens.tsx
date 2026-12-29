import { springs, type SpringName } from "@kilnui/react";
import { Button } from "@kilnui/react/porcelain";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import type { ThemeDemos } from "../demos";
import themeCss from "../../../../packages/kiln/src/core/theme.css?raw";
import { stageProps } from "./stage";

/* The theme's tokens as swatches: colour, radius, shadow, type and motion, each with what it is for. Every one reads
   the live value, so the Light and Dark switch shows here at once. */

/** What each token is for, from its role comment in core/theme.css: "color-panel" is "cards, fields and sheets". */
const ROLES: Record<string, string> = Object.fromEntries(
  Array.from(themeCss.matchAll(/--((?:color|radius|shadow)-[\w-]+):\s*var\(--kiln-[\w-]+\);\s*\/\*\s*(.+?)\s*\*\//g), (m) => [m[1]!, m[2]!]),
);

const COLOR_GROUPS: { title: string; tokens: string[] }[] = [
  { title: "Surfaces", tokens: ["page", "backdrop", "panel", "float", "inset", "tint", "rail", "rail-strong"] },
  { title: "Ink and lines", tokens: ["ink", "ink-muted", "ink-faint", "line", "contrast", "spotlight"] },
  { title: "Signal", tokens: ["signal", "signal-wash", "signal-ink"] },
  { title: "Status", tokens: ["positive", "positive-wash", "caution", "caution-wash", "critical", "critical-wash"] },
  { title: "AI", tokens: ["ai", "ai-wash", "ai-ink"] },
  { title: "Data", tokens: ["viz-1", "viz-2", "viz-3", "viz-4", "viz-5"] },
];

const RADII = ["micro", "mini", "key", "chip", "control-xs", "control-sm", "control", "control-lg", "menu", "nested", "panel", "panel-lg"];

// Literal class names, so Tailwind finds them when it scans this file.
const TYPE_SCALE = [
  { name: "display-lg", className: "text-display-lg font-semibold tracking-[-0.025em]" },
  { name: "display", className: "text-display font-semibold tracking-[-0.02em]" },
  { name: "heading", className: "text-heading font-semibold tracking-[-0.015em]" },
  { name: "title", className: "text-title font-medium" },
  { name: "lead", className: "text-lead" },
  { name: "body", className: "text-body" },
  { name: "label", className: "text-label" },
  { name: "caption", className: "text-caption" },
  { name: "micro", className: "text-micro" },
];

const SHADOWS = [
  { name: "resting", className: "shadow-resting" },
  { name: "floating", className: "shadow-floating" },
  { name: "control", className: "shadow-control" },
  { name: "hairline", className: "shadow-hairline" },
  { name: "button", className: "shadow-button" },
  { name: "button-primary", className: "shadow-button-primary bg-[image:var(--kiln-button-primary-fill)]" },
];

/** The tokens on a page of their own (/tokens). */
export function TokensPage({ theme }: { theme: ThemeDemos }) {
  return (
    <>
      <header className="pt-8 pb-6 lg:pt-10">
        <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
          Tokens
        </h1>
        <p className="mt-1 text-label leading-5 text-ink-muted">What every {theme.meta.name} component is drawn with. Use them as utilities: bg-panel, text-ink-muted, rounded-panel.</p>
      </header>
      <TokenCards theme={theme} headingLevel={2} />
    </>
  );
}

/** Every token group on cards. `headingLevel` is the level of each card's title. The cards are a stage in the page's
 * theme (gallery/stage.ts), so they show that theme's values while the shell around them stays Porcelain. */
export function TokenCards({ theme, headingLevel = 3 }: { theme: ThemeDemos; headingLevel?: 2 | 3 }) {
  const GroupHeading = `h${headingLevel + 1}` as "h3" | "h4";
  // The cards show the theme's values without wearing its skin, so they ask for its stylesheet themselves.
  useEffect(() => void theme.stylesheet?.(), [theme]);
  return (
    <div {...stageProps(theme, "follow")} className={`grid grid-cols-1 gap-4 xl:grid-cols-2 ${theme.id === "porcelain" ? "" : "rounded-panel bg-backdrop p-2 sm:p-4"}`}>
      <TokenCard level={headingLevel} title="Colour" className="xl:col-span-2">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {COLOR_GROUPS.map((group) => (
            <div key={group.title}>
              <GroupHeading className="text-label font-medium leading-5 text-ink">{group.title}</GroupHeading>
              <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-x-2 gap-y-3">
                {group.tokens.map((token) => (
                  <li key={token} className="min-w-0">
                    <span aria-hidden className="block h-11 rounded-control shadow-[inset_0_0_0_1px_var(--kiln-line-soft)]" style={{ background: `var(--kiln-${token})` }} />
                    <code className="mt-1 block truncate font-mono text-caption leading-4 text-ink">{token}</code>
                    {ROLES[`color-${token}`] && <span className="block text-caption leading-4 text-ink-muted">{ROLES[`color-${token}`]}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </TokenCard>

      <TokenCard level={headingLevel} title="Radius">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-x-3 gap-y-4">
          {RADII.map((name) => (
            <li key={name} className="min-w-0">
              <span aria-hidden className="block h-14 border border-line bg-inset" style={{ borderRadius: `var(--kiln-radius-${name})` }} />
              <code className="mt-1 block truncate font-mono text-caption leading-4 text-ink">{name}</code>
              {ROLES[`radius-${name}`] && <span className="block text-caption leading-4 text-ink-muted">{ROLES[`radius-${name}`]}</span>}
            </li>
          ))}
        </ul>
      </TokenCard>

      <TokenCard level={headingLevel} title="Shadow">
        <ul className="grid grid-cols-2 gap-4 p-1 sm:grid-cols-3">
          {SHADOWS.map((shadow) => (
            <li key={shadow.name} className="min-w-0">
              <span aria-hidden className={`block h-14 rounded-control bg-panel ${shadow.className}`} />
              <code className="mt-2 block truncate font-mono text-caption leading-4 text-ink">{shadow.name}</code>
              {ROLES[`shadow-${shadow.name}`] && <span className="block text-caption leading-4 text-ink-muted">{ROLES[`shadow-${shadow.name}`]}</span>}
            </li>
          ))}
        </ul>
      </TokenCard>

      <TokenCard level={headingLevel} title="Type">
        <ul className="flex flex-col gap-2">
          {TYPE_SCALE.map((step) => (
            <li key={step.name} className="flex min-w-0 items-baseline gap-4">
              <code className="w-20 shrink-0 font-mono text-caption text-ink-faint">{step.name}</code>
              <span className={`min-w-0 truncate leading-tight text-ink ${step.className}`}>Fired at 1,240°</span>
            </li>
          ))}
        </ul>
      </TokenCard>

      <TokenCard level={headingLevel} title="Motion" note="The springs every theme moves on. With reduced motion, things jump instead.">
        <SpringDemo />
      </TokenCard>
    </div>
  );
}

function TokenCard({ level, title, note, className = "", children }: { level: 2 | 3; title: string; note?: string; className?: string; children: ReactNode }) {
  const Heading = `h${level}` as const;
  return (
    <div className={`min-w-0 rounded-panel bg-panel p-5 shadow-resting ${className}`}>
      <Heading className="text-body font-medium leading-5 text-ink">{title}</Heading>
      {note ? <p className="mt-0.5 mb-4 text-label leading-5 text-ink-muted">{note}</p> : <div className="mb-4" />}
      {children}
    </div>
  );
}

function SpringDemo() {
  const [moved, setMoved] = useState(false);
  const names = Object.keys(springs) as SpringName[];
  return (
    <div className="flex flex-col gap-3">
      {names.map((name) => (
        <div key={name} className="flex items-center gap-3">
          <code className="w-14 shrink-0 font-mono text-caption text-ink-muted">{name}</code>
          <div className={`flex h-7 flex-1 items-center rounded-full bg-inset px-1 ${moved ? "justify-end" : "justify-start"}`}>
            {/* A layout animation: the dot's place changes with the track's alignment, and the spring carries it there. */}
            <motion.span layout aria-hidden className="size-5 rounded-full bg-signal shadow-button" transition={springs[name]} />
          </div>
        </div>
      ))}
      <Button size="sm" variant="secondary" className="self-start" onClick={() => setMoved((m) => !m)}>
        {moved ? "Send them back" : "Play the springs"}
      </Button>
    </div>
  );
}
