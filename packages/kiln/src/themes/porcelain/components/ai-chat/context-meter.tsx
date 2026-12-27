/*!
 * Kiln · Porcelain · Context meter
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/context-meter.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and Kiln's data colours; plain English props instead of the translation helpers;
 * the breakdown is a preview on hover, focus and tap (Floating UI, mounted where useLayerHost says) in place of beUI's
 * pill-to-panel morph; a ring or a bar; near the limit a warning icon and line join the colour, and a Compact button
 * sits beside the meter rather than inside the panel.
 */
"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useMergeRefs } from "@floating-ui/react";
import { Shrink, TriangleAlert } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { AgentPreview, useAgentPreview, useAnnouncer } from "../../../../core/ai-agents.js";
import { Button } from "../actions/button.js";
import { fillLabel } from "../../../../core/controls.js";

export type ContextMeterVariant = "ring" | "bar";
export type ContextMeterLevel = "normal" | "warning" | "danger";

export interface ContextMeterSegment {
  /** A stable key. */
  key: string;
  /** What it is, e.g. "System prompt", "Messages", "Files" or "Tools". */
  label: string;
  /** Tokens it takes, e.g. 18400. */
  tokens: number;
}

export interface ContextMeterProps extends Omit<ComponentProps<"button">, "children" | "title"> {
  /** What fills the context window, in order. The meter shows their sum. */
  segments: ContextMeterSegment[];
  /** The window's size in tokens, e.g. 200000. */
  limit: number;
  /** A small ring with the percent, or a short bar. */
  variant?: ContextMeterVariant;
  /** Share of the window (0 to 1) where the warning starts, e.g. 0.8. */
  warnAt?: number;
  /** Share of the window (0 to 1) where it turns critical, e.g. 0.95. */
  dangerAt?: number;
  /** Formats a token count. Default: compact in `locale`, e.g. "42.1k". */
  formatTokens?: (tokens: number) => string;
  /** The locale token counts are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Which side the breakdown prefers; it flips when there is no room. */
  side?: "top" | "bottom";
  /** The breakdown's heading and the start of the meter's name, e.g. "Context". */
  title?: string;
  /** Shows a Compact button beside the meter once it reaches the warning; shrink the segments yourself. */
  onCompact?: () => void;
  /** The Compact button shows a spinner while your compaction runs. */
  compacting?: boolean;
  /** The Compact button's text, e.g. "Summarize". */
  compactLabel?: string;
  /** The line under the breakdown at the warning level. */
  warningLabel?: string;
  /** The line under the breakdown near the limit. */
  dangerLabel?: string;
  /** The row for what is left, e.g. "Available". */
  freeLabel?: string;
  /** The other words it writes itself, to translate them, e.g. `{ usage: "{used} von {limit} Tokens" }`. */
  labels?: Partial<ContextMeterLabels>;
}

/** The words Context meter writes itself, besides the props above. `{percent}` comes written in `locale`, e.g. "42%". */
export interface ContextMeterLabels {
  /** The meter's name: "{title}: {percent} used, {used} of {limit} tokens". */
  name: string;
  /** Its name at the warning level: "{title}: {percent} used, {used} of {limit} tokens. Nearing the limit". */
  nameWarning: string;
  /** Its name near the limit: "{title}: {percent} used, {used} of {limit} tokens. Almost full". */
  nameDanger: string;
  /** The line under the breakdown's heading: "{used} of {limit} tokens". */
  usage: string;
  /** Announced on crossing into the warning or near the limit; `{message}` is the level's line: "{title} {percent} full. {message}". */
  crossed: string;
}

const DEFAULT_LABELS: ContextMeterLabels = {
  name: "{title}: {percent} used, {used} of {limit} tokens",
  nameWarning: "{title}: {percent} used, {used} of {limit} tokens. Nearing the limit",
  nameDanger: "{title}: {percent} used, {used} of {limit} tokens. Almost full",
  usage: "{used} of {limit} tokens",
  crossed: "{title} {percent} full. {message}",
};

const compactIn = (locale: string) => (tokens: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(tokens).toLowerCase();

// Kiln's data colours in their fixed order; a sixth segment onward reuses the last.
const SHADES = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const shade = (i: number) => SHADES[Math.min(i, SHADES.length - 1)];

// The arc and the percent: ink while there is room, then the status inks (the solids are under 3:1 on a panel).
const LEVEL_TONE: Record<ContextMeterLevel, string> = {
  normal: "text-ink",
  warning: "text-caution-ink",
  danger: "text-critical-ink",
};

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const FILL = { type: "spring", duration: 0.55, bounce: 0.18 } as const;

export function ContextMeter({
  segments,
  limit,
  variant = "ring",
  warnAt = 0.8,
  dangerAt = 0.95,
  locale = "en-US",
  formatTokens = compactIn(locale),
  side = "top",
  title = "Context window",
  onCompact,
  compacting = false,
  compactLabel = "Compact",
  warningLabel = "Nearing the limit. Compact the chat to free up room.",
  dangerLabel = "Almost full. The oldest messages will be dropped next.",
  freeLabel = "Free",
  labels,
  className = "",
  ref,
  ...rest
}: ContextMeterProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const preview = useAgentPreview({ placement: side, delay: 120 });
  const merged = useMergeRefs([preview.refs.setReference, ref]);

  const used = segments.reduce((sum, s) => sum + Math.max(0, s.tokens), 0);
  // Rounded, so the numbers written into the page are the same on the server and in the browser.
  const share = limit > 0 ? Math.round(Math.min(1, used / limit) * 1000) / 1000 : 0;
  const percent = Math.round(share * 100);
  // From the rounded percent, so the colour always agrees with the number shown.
  const level: ContextMeterLevel = percent >= dangerAt * 100 ? "danger" : percent >= warnAt * 100 ? "warning" : "normal";
  const usedText = formatTokens(used);
  const limitText = formatTokens(limit);
  const percentText = (percent / 100).toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  const name = fillLabel(level === "danger" ? t.nameDanger : level === "warning" ? t.nameWarning : t.name, { title, percent: percentText, used: usedText, limit: limitText });

  // The ring and the bar follow the share on one spring; reduced motion jumps.
  const progress = useMotionValue(share);
  useEffect(() => {
    if (reduce) {
      progress.jump(share);
      return;
    }
    const controls = animate(progress, share, FILL);
    return () => controls.stop();
  }, [share, reduce, progress]);
  // A round cap draws a dot at 0, so the arc hides until there is something to show.
  const arcOpacity = useTransform(progress, (v) => (v > 0.001 ? 1 : 0));
  const barWidth = useTransform(progress, (v) => `${(v * 100).toFixed(2)}%`);

  // Crossing into the warning or near the limit is announced; the changes in between are not.
  const [said, say, quiet] = useAnnouncer();
  const lastLevel = useRef(level);
  useEffect(() => {
    if (level === lastLevel.current) return;
    const rising = level !== "normal" && (lastLevel.current === "normal" || level === "danger");
    lastLevel.current = level;
    if (rising) say(fillLabel(t.crossed, { title, percent: percentText, message: level === "danger" ? dangerLabel : warningLabel }));
    else quiet();
  }, [level, percentText, title, warningLabel, dangerLabel, say, quiet, t.crossed]);

  // Where each segment ends along the bar, 0 to 1.
  let run = 0;
  const ends = segments.map((s) => {
    run += Math.max(0, s.tokens);
    return limit > 0 ? Math.round(Math.min(1, run / limit) * 1000) / 1000 : 0;
  });

  return (
    // Like Copy button: the classes go on the wrapper, the button attributes on the button.
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        {...preview.getReferenceProps(rest)}
        ref={merged}
        aria-label={name}
        data-level={level}
        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-panel ps-2 pe-2.5 text-caption font-medium leading-4 shadow-control transition-colors hover:bg-inset ${LEVEL_TONE[level]} ${ring}`}
      >
        {variant === "ring" ? (
          <svg aria-hidden width={16} height={16} viewBox="0 0 16 16" className="shrink-0 -rotate-90">
            <circle cx={8} cy={8} r={6.5} fill="none" stroke="var(--kiln-rail)" strokeWidth={2} />
            <motion.circle cx={8} cy={8} r={6.5} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" style={{ pathLength: progress, opacity: arcOpacity }} />
          </svg>
        ) : (
          <span aria-hidden className="relative h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-rail">
            <motion.span className="absolute inset-y-0 start-0 rounded-full bg-current" style={{ width: barWidth }} />
          </span>
        )}
        {level !== "normal" && <TriangleAlert aria-hidden size={14} strokeWidth={1.75} className="shrink-0" />}
        {/* A fixed width, so 9% and 100% take the same room. */}
        <span aria-hidden className="w-[4ch] text-end tabular-nums">
          {percentText}
        </span>
      </button>
      {onCompact && level !== "normal" && (
        <Button size="xs" variant="ghost" leadingIcon={<Shrink />} loading={compacting} onClick={onCompact}>
          {compactLabel}
        </Button>
      )}

      <AgentPreview preview={preview} reduce={reduce} className="w-[288px] max-w-[calc(100vw-16px)] rounded-menu bg-float p-3.5 text-start shadow-floating">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-label font-medium leading-5 text-ink">{title}</span>
          <span className={`text-label font-medium leading-5 tabular-nums ${LEVEL_TONE[level]}`}>{percentText}</span>
        </span>
        <span className="mt-0.5 block text-caption leading-4 tabular-nums text-ink-muted">
          {fillLabel(t.usage, { used: usedText, limit: limitText })}
        </span>
        {/* The segments side by side on one track; the list under it carries the numbers. */}
        <span aria-hidden className="mt-3 flex h-2 overflow-hidden rounded-full bg-rail">
          {segments.map((s, i) => (
            <motion.span
              key={s.key}
              className="h-full border-e-2 border-float last:border-e-0"
              style={{ backgroundColor: shade(i) }}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${((ends[i] - (ends[i - 1] ?? 0)) * 100).toFixed(2)}%` }}
              transition={reduce ? { duration: 0 } : { ...FILL, delay: 0.04 * i }}
            />
          ))}
        </span>
        <span className="mt-3 flex flex-col gap-1.5 text-caption leading-4">
          {segments.map((s, i) => (
            <span key={s.key} className="flex items-center gap-2">
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: shade(i) }} />
              <span className="min-w-0 flex-1 truncate text-ink">{s.label}</span>
              <span className="tabular-nums text-ink-muted">{formatTokens(Math.max(0, s.tokens))}</span>
              <span className="w-[4ch] text-end tabular-nums text-ink-muted">{limit > 0 ? Math.round((Math.max(0, s.tokens) / limit) * 100) : 0}%</span>
            </span>
          ))}
          <span className="flex items-center gap-2 text-ink-muted">
            <span aria-hidden className="size-2 shrink-0 rounded-full shadow-[inset_0_0_0_1px_var(--kiln-rail-strong)]" />
            <span className="min-w-0 flex-1 truncate">{freeLabel}</span>
            <span className="tabular-nums">{formatTokens(Math.max(0, limit - used))}</span>
            <span className="w-[4ch] text-end tabular-nums">{100 - percent}%</span>
          </span>
        </span>
        {level !== "normal" && (
          <span className={`mt-3 flex items-start gap-1.5 rounded-control-sm px-2.5 py-2 text-caption leading-4 ${level === "danger" ? "bg-critical-wash text-critical-ink" : "bg-caution-wash text-caution-ink"}`}>
            <TriangleAlert aria-hidden size={14} strokeWidth={1.75} className="mt-px shrink-0" />
            {level === "danger" ? dangerLabel : warningLabel}
          </span>
        )}
      </AgentPreview>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
