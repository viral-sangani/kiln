/*!
 * Kiln · Porcelain · Badge
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/feedback/badge.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Zap } from "lucide-react";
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

export function Badge({ tone = "neutral", variant = "soft", size = "md", dot = false, icon, live = false, children, className = "", style, ...rest }: BadgeProps) {
  const reduce = useReduceMotion();
  const s = SIZES[size];
  const lead = icon ?? (tone === "pro" ? <Zap fill="currentColor" strokeWidth={1.5} /> : null);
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
        <span className={`grid shrink-0 place-items-center ${s.icon}`}>{lead}</span>
      ) : dot ? (
        // An SVG circle stays round at any zoom.
        <motion.svg
          key={tone}
          aria-hidden
          layout={reduce ? false : "position"}
          width={s.dot}
          height={s.dot}
          viewBox="0 0 8 8"
          className={`shrink-0 ${variant === "soft" ? "text-[var(--tone)]" : ""}`}
          initial={reduce ? false : { scale: 0.3 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 20 }}
        >
          <circle cx={4} cy={4} r={4} fill="currentColor" />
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
