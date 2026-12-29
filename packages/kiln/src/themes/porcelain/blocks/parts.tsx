"use client";

/*
 * Kiln blocks: shared parts. Original Kiln work (not ported).
 */

import { useId, useLayoutEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useSkin } from "../../../core/skin.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { Skeleton, SkeletonGroup } from "../components/feedback/skeleton.js";

/* ---------------------------------------------------------------------------------------------- */
/* Panel                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

export interface PanelProps extends Omit<ComponentProps<"section">, "title"> {
  /** A long scrolling surface keeps its own material. The smaller data cards can refract their backdrop. */
  sheet?: boolean;
  /** The panel's heading. It also names the section for assistive tech. */
  title?: ReactNode;
  /** Muted line under the title, e.g. the period. */
  description?: ReactNode;
  /** One action or status at the top right. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  level?: HeadingLevel;
  /** Inner padding: "md" is 20px, "lg" is 24px, "none" leaves it to the content. */
  padding?: "none" | "md" | "lg";
  /** Shows placeholders instead of the content while its data loads. */
  loading?: boolean;
  /** Shown instead of the content when the data could not load, e.g. "Couldn't load revenue". */
  error?: ReactNode;
  /** Called by the error's retry button; without it there is no button. */
  onRetry?: () => void;
  /** Words for the loading and error states. */
  stateLabels?: Partial<PanelStateLabels>;
}

/** Words a data block writes while it loads or when it fails. */
export interface PanelStateLabels {
  /** What the loading placeholders announce. */
  loading: string;
  /** The error's retry button. */
  retry: string;
}

/** The props every data block passes on to its panel for its loading and error states. */
export type PanelStateProps = Pick<PanelProps, "loading" | "error" | "onRetry" | "stateLabels">;

const PANEL_STATE_LABELS: PanelStateLabels = { loading: "Loading", retry: "Try again" };

/** The card every block sits in: a panel surface, the resting shadow and the panel radius. */
export function Panel({ title, description, action, level = 2, padding = "md", sheet = false, loading, error, onRetry, stateLabels, className = "", children, ...rest }: PanelProps) {
  const Heading = `h${level}` as const;
  const t = { ...PANEL_STATE_LABELS, ...stateLabels };
  const sub = `h${Math.min(level + 1, 4)}` as "h3" | "h4";
  const headingId = useId();
  const skin = useSkin("panel", sheet ? "sheet" : "panel");
  return (
    <section
      {...skin?.host}
      aria-labelledby={title ? headingId : undefined}
      className={`@container min-w-0 rounded-panel bg-panel text-ink shadow-resting ${sheet ? "kiln-glass-panel" : ""} ${padding === "md" ? "p-5" : padding === "lg" ? "p-6" : ""} ${className}`}
      {...rest}
    >
      {skin?.layer}
      {(title || action) && (
        <header className={`flex items-start justify-between gap-3 ${padding === "none" ? "px-5 pt-5" : ""}`}>
          <div className="min-w-0">
            {title && (
              <Heading id={headingId} className="text-body font-medium leading-5 text-ink">
                {title}
              </Heading>
            )}
            {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      {error ? (
        <EmptyState variant="error" size="sm" headingAs={sub} title={error} className="mt-4" primaryAction={onRetry ? { label: t.retry, onClick: onRetry } : undefined} />
      ) : loading ? (
        <SkeletonGroup label={t.loading} className={`mt-4 flex flex-col gap-3 ${padding === "none" ? "px-5 pb-5" : ""}`}>
          <Skeleton shape="block" height={32} width="45%" />
          <Skeleton width="70%" />
          <Skeleton shape="block" height={88} />
        </SkeletonGroup>
      ) : (
        children
      )}
    </section>
  );
}

/** A custom Floating UI layer follows its anchor and its own entrance animation, just like Popover. */
export function useFloatingPanel(kind: "menu" | "popover", { transform, top, left }: CSSProperties) {
  const skin = useSkin(kind, kind === "menu" ? "float" : "panel");
  const ref = useRef<HTMLDivElement>(null);
  const moved = skin?.moved;
  useLayoutEffect(() => {
    if (moved && ref.current) moved(ref.current);
  }, [moved, transform, top, left]);
  return {
    props: { ...skin?.host, ref, onAnimationStart: moved && (() => { if (ref.current) moved(ref.current); }) },
    layer: skin?.layer,
  };
}

/* ---------------------------------------------------------------------------------------------- */
/* Delta                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

export interface DeltaProps {
  /** The change in percent, as StatCard takes it: 12.4 reads "+12.4%". With `unit`, 2.1 reads "+2.1 pts". */
  value: number;
  /** Which way is good news: "up" for revenue, "down" for costs. Sets green or red. */
  goodDirection?: "up" | "down";
  /** Replaces the percent sign, e.g. " pts". */
  unit?: string;
  /** Muted text after the change, e.g. "vs yesterday". */
  comparison?: string;
  /** Formats the number, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  className?: string;
}

/** A signed change with an arrow, green when it is good news and red when it is not. */
export function Delta({ value, goodDirection = "up", unit = "%", comparison, locale = "en-US", className = "" }: DeltaProps) {
  // Rounded first, so a change that shows as 0 reads as flat rather than as a tiny rise.
  const shown = Math.round(value * 10) / 10;
  const flat = shown === 0;
  const better = flat ? null : (shown > 0) === (goodDirection === "up");
  const tone = better === null ? "text-ink-muted" : better ? "text-positive-ink" : "text-critical-ink";
  const text = `${shown > 0 ? "+" : shown < 0 ? "−" : ""}${Math.abs(shown).toLocaleString(locale, { maximumFractionDigits: 1 })}${unit}`;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1 text-label leading-5 ${className}`}>
      <span className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${tone}`}>
        {!flat && (shown > 0 ? <ArrowUpRight aria-hidden size={14} strokeWidth={2} /> : <ArrowDownRight aria-hidden size={14} strokeWidth={2} />)}
        <span dir="ltr">{text}</span>
      </span>
      {comparison && <span className="text-ink-muted">{comparison}</span>}
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Sparkline                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

export interface SparklineProps {
  values: number[];
  /** Pixel size of the drawing (it scales to its box). */
  width?: number;
  height?: number;
  /** Accessible description; leave it out when nearby text already says the same. */
  label?: string;
  className?: string;
}

/** A small trend line with a soft fill, coloured by the first data colour. */
export function Sparkline({ values, width = 96, height = 28, label, className = "" }: SparklineProps) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 2 - ((v - min) / span) * (height - 4)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`overflow-visible text-viz-1 ${className}`}
      style={{ width, height }}
    >
      <path d={`${line} L${width},${height} L0,${height} Z`} fill="currentColor" opacity={0.1} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Formatting                                                                                     */
/* ---------------------------------------------------------------------------------------------- */

export const money = (value: number, currency = "USD", locale = "en-US", digits = 0) =>
  new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

export const moneyCompact = (value: number, currency = "USD", locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(value);

export const compact = (value: number, locale = "en-US") => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);

/** 402 → "6m 42s", 3725 → "1h 2m", 48 → "48s". */
export const duration = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${String(rest).padStart(2, "0")}s` : `${rest}s`;
};

/** Heading level for a block's title, so it fits the page's outline. */
export type HeadingLevel = 2 | 3 | 4;

export const percent = (fraction: number, digits = 0, locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(fraction);

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
