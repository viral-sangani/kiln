/*!
 * Kiln · Porcelain · Badge
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/feedback/badge.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/animated-badge.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: from beUI's animated badge, `statusIcon` (each tone's own icon, which rolls in when the tone changes),
 * `loading` (a spinning loader) and `pulse` (a halo that breathes behind the dot or icon, never under the label).
 */
"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Circle, Info, LoaderCircle, TriangleAlert, X, Zap } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "pro";
export type BadgeVariant = "soft" | "outline" | "solid";
export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps extends ComponentProps<"span"> {
  /** Pro is the plan marker: green, with a bolt. */
  tone?: BadgeTone;
  /** The Figma "Style" axis. Use Outline on a tinted row, where Soft would disappear. */
  variant?: BadgeVariant;
  /** 18, 20 and 24 px tall. */
  size?: BadgeSize;
  /** A dot before the label. */
  dot?: boolean;
  /** An icon before the label, in place of the dot. */
  icon?: ReactNode;
  /** Announce label changes to screen readers (for a status that updates, e.g. "Syncing" to "Synced"). */
  live?: boolean;
  /** The tone's own icon before the label: a circle, info, check, warning, cross or bolt. A new tone rolls it in. */
  statusIcon?: boolean;
  /** Work in progress: a spinning loader leads the label, e.g. "Deploying". */
  loading?: boolean;
  /** The dot or icon breathes a halo, for a status that is live right now, e.g. "Recording". */
  pulse?: boolean;
}

const spring = springs.glide;

// Each tone is a set of variables built from Kiln's tokens. Text mixes the hue with --kiln-ink,
// so it reads on the soft fill in light and dark.
const hue = (token: string, text: string, solid: string, on: string) =>
  ({
    "--tone": `var(${token})`,
    "--tone-soft": `var(${token}-wash)`,
    "--tone-text": text,
    "--tone-edge": `color-mix(in srgb, var(${token}) 38%, transparent)`,
    "--tone-solid": solid,
    "--tone-on": on,
  }) as CSSProperties;

const mixFg = (token: string, pct: number) => `color-mix(in srgb, var(${token}) ${pct}%, var(--kiln-ink))`;

const TONES: Record<BadgeTone, CSSProperties> = {
  neutral: {
    "--tone": "var(--kiln-ink-faint)",
    "--tone-soft": "color-mix(in srgb, var(--kiln-ink) 6%, transparent)",
    "--tone-text": "var(--kiln-ink-muted)",
    "--tone-edge": "var(--kiln-line-soft)",
    "--tone-solid": "var(--kiln-contrast)",
    "--tone-on": "var(--kiln-on-contrast)",
  } as CSSProperties,
  // Solid fills follow one rule per mode: deep with light text in Light, light with dark text in Dark.
  accent: hue("--kiln-signal", "var(--kiln-signal-ink)", "var(--kiln-signal-ink)", "var(--kiln-on-contrast)"),
  success: hue("--kiln-positive", mixFg("--kiln-positive", 62), mixFg("--kiln-positive", 80), "var(--kiln-on-contrast)"),
  warning: hue("--kiln-caution", mixFg("--kiln-caution", 62), "var(--kiln-caution)", "color-mix(in srgb, var(--kiln-caution) 25%, black)"),
  danger: hue("--kiln-critical", mixFg("--kiln-critical", 62), mixFg("--kiln-critical", 80), "var(--kiln-on-contrast)"),
  pro: hue("--kiln-positive", mixFg("--kiln-positive", 62), mixFg("--kiln-positive", 80), "var(--kiln-on-contrast)"),
};

const VARIANTS: Record<BadgeVariant, string> = {
  soft: "bg-[var(--tone-soft)] text-[color:var(--tone-text)]",
  outline: "bg-panel text-[color:var(--tone-text)] shadow-[inset_0_0_0_1px_var(--tone-edge)]",
  solid: "bg-[var(--tone-solid)] text-[color:var(--tone-on)]",
};

const SIZES: Record<BadgeSize, { box: string; dot: number; icon: string }> = {
  sm: { box: "h-[18px] gap-1 px-1.5 text-caption leading-4", dot: 6, icon: "[&_svg]:size-3" },
  md: { box: "h-5 gap-1 px-2 text-caption leading-4", dot: 6, icon: "[&_svg]:size-3.5" },
  lg: { box: "h-6 gap-1.5 px-2.5 text-label leading-5", dot: 8, icon: "[&_svg]:size-4" },
};

// Each tone's own icon, for `statusIcon`: shape as well as colour says what the badge means.
const STATUS_ICONS: Record<BadgeTone, ReactNode> = {
  neutral: <Circle strokeWidth={2} />,
  accent: <Info strokeWidth={2} />,
  success: <Check strokeWidth={2.25} />,
  warning: <TriangleAlert strokeWidth={2} />,
  danger: <X strokeWidth={2.25} />,
  pro: <Zap fill="currentColor" strokeWidth={1.5} />,
};

export function Badge({
  tone = "neutral",
  variant = "soft",
  size = "md",
  dot = false,
  icon,
  live = false,
  statusIcon = false,
  loading = false,
  pulse = false,
  children,
  className = "",
  style,
  ...rest
}: BadgeProps) {
  const reduce = useReduceMotion();
  const s = SIZES[size];
  const lead = loading ? (
    reduce ? (
      <LoaderCircle />
    ) : (
      <motion.span className="grid" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
        <LoaderCircle />
      </motion.span>
    )
  ) : (
    (icon ?? (statusIcon ? STATUS_ICONS[tone] : tone === "pro" ? <Zap fill="currentColor" strokeWidth={1.5} /> : null))
  );
  // A new lead (another tone's icon, the loader, a custom icon) rolls in like the label.
  const leadKey = loading ? "loading" : icon ? "icon" : statusIcon ? tone : "lead";
  // A halo breathes behind the dot or icon: it never sits under the label, so the label's contrast holds.
  const halo = pulse && !reduce && (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-full bg-current"
      initial={{ opacity: 0.3, scale: 0.6 }}
      animate={{ opacity: [0.3, 0], scale: [0.6, 1.5] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
    />
  );
  // A new label slides in; a changed number in it ("3 new" to "4 new"), or any other content, just updates in place.
  const labelKey = typeof children === "string" ? children.replace(/\d+/g, "#") : "label";

  return (
    <motion.span
      {...(rest as ComponentProps<typeof motion.span>)}
      // The pill eases to a new label's width with the label's spring.
      layout={reduce ? false : "size"}
      transition={spring}
      style={{ ...TONES[tone], borderRadius: 9999, ...style }}
      className={`relative inline-flex shrink-0 items-center overflow-hidden whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-200 ${s.box} ${VARIANTS[variant]} ${className}`}
    >
      {lead ? (
        <span className={`relative grid shrink-0 place-items-center ${s.icon}`}>
          {halo}
          <AnimatePresence initial={false}>
            <motion.span
              key={leadKey}
              className="col-start-1 row-start-1 grid place-items-center"
              initial={{ opacity: 0, y: reduce ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0 : 0.12 } }}
              transition={reduce ? { duration: 0 } : spring}
            >
              {lead}
            </motion.span>
          </AnimatePresence>
        </span>
      ) : dot || pulse ? (
        // An SVG circle stays round at any zoom.
        <motion.svg
          key={tone}
          aria-hidden
          layout={reduce ? false : "position"}
          width={s.dot}
          height={s.dot}
          viewBox="0 0 8 8"
          overflow="visible"
          className={`shrink-0 ${variant === "soft" ? "text-[var(--tone)]" : ""}`}
          initial={reduce ? false : { scale: 0.3 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 20 }}
        >
          <circle cx={4} cy={4} r={4} fill="currentColor" />
          {pulse && !reduce && (
            <motion.circle
              cx={4}
              cy={4}
              r={4}
              fill="currentColor"
              initial={{ opacity: 0.4, scale: 1 }}
              animate={{ opacity: [0.4, 0], scale: [1, 2.2] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
          )}
        </motion.svg>
      ) : null}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={labelKey}
          layout={reduce ? false : "position"}
          // With `live`, the sr-only copy below is what assistive tech reads (the exiting label would be read twice).
          aria-hidden={live || undefined}
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -8 }}
          transition={spring}
        >
          {children}
        </motion.span>
      </AnimatePresence>
      {live && (
        <span className="sr-only" role="status" aria-live="polite">
          {children}
        </span>
      )}
    </motion.span>
  );
}
