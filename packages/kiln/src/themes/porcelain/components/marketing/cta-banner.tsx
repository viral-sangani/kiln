/*!
 * Kiln · Porcelain · Cta banner
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/cta-banner.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: native props on the root; a mirrored arrow and text-end in right-to-left pages; neutral sample text.
 * Also: a centered layout (`align="center"`) and fine print under the buttons (`note`), from Arc
 * (https://github.com/kuratlielia/uiarc), registry/blocks/cta-section/cta-section.tsx @ 8302b52. Copyright (c) 2026
 * Elia Kuratli.
 */
"use client";

import { useId, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { motion, useAnimationFrame, useMotionValue, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export interface CtaAction {
  /** The button's words. */
  label: ReactNode;
  /** Renders a link; without it the action is a button. */
  href?: string;
  /** Runs on click. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface CtaBannerProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** A short line above the headline. */
  eyebrow?: ReactNode;
  /** The headline. */
  title: ReactNode;
  /** One line under the headline. */
  description?: ReactNode;
  /** The main action, drawn dark with an arrow. */
  primary: CtaAction;
  /** A quieter action next to it. */
  secondary?: CtaAction;
  /** Holds the light where it is (also stopped under reduced motion). */
  paused?: boolean;
  /** One lap of the light around the edge, in ms. Default 9000. */
  lapDuration?: number;
  /** Heading level of the headline. Default 2. */
  headingLevel?: 2 | 3;
  /** "start": the copy and buttons side by side (default). "center": a centered closing section, the buttons under the copy. */
  align?: "start" | "center";
  /** Fine print under the buttons, e.g. "Orders close at 6 pm for next-day baking". */
  note?: ReactNode;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const btn = `inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-body font-medium leading-5 tracking-[-0.006em] transition-transform motion-safe:active:scale-[0.97] ${focusRing}`;
const RADIUS = 24;
/** Where the light rests before it moves, as a share of the edge (0 is the top left after the corner). */
const START = -6;

function Action({ a, className, children }: { a: CtaAction; className: string; children: ReactNode }) {
  if (a.href)
    return (
      <a href={a.href} onClick={a.onClick} className={className}>
        {children}
      </a>
    );
  return (
    <button type="button" onClick={a.onClick} className={className}>
      {children}
    </button>
  );
}

/**
 * The closing call to action of a page: headline, one line and two buttons on a card whose 1 px edge carries a soft
 * light that travels slowly around it. The light is three stacked dashes of the same edge path (narrow and bright
 * over wide and faint, plus a blurred glow), centred on one point, so its ends fade instead of stopping hard.
 */
export function CtaBanner({ eyebrow, title, description, primary, secondary, paused = false, lapDuration = 9000, headingLevel = 2, align = "start", note, className = "", ...rest }: CtaBannerProps) {
  const reduce = useReduceMotion();
  const id = useId();
  const H = `h${headingLevel}` as "h2" | "h3";
  const centered = align === "center";

  // The edge is measured as 100 units (pathLength), so the dash sizes hold for any card size.
  const offset = useMotionValue(START);
  useAnimationFrame((_, delta) => {
    if (paused || reduce) return;
    offset.set((offset.get() - (delta / lapDuration) * 100) % 100);
  });
  const core = offset;
  const mid = useTransform(offset, (o) => o + 3);
  const wide = useTransform(offset, (o) => o + 6);

  const rect = { x: 0.5, y: 0.5, rx: RADIUS - 0.5, pathLength: 100, fill: "none", style: { width: "calc(100% - 1px)", height: "calc(100% - 1px)" } };

  return (
    <section
      aria-labelledby={`${id}-title`}
      {...rest}
      className={`@container relative w-full overflow-visible rounded-panel-lg bg-panel bg-[radial-gradient(120%_90%_at_50%_0%,color-mix(in_srgb,var(--kiln-ink)_4%,transparent),transparent_70%)] shadow-[0_1px_2px_color-mix(in_srgb,var(--kiln-shade)_4%,transparent),0_8px_24px_-8px_color-mix(in_srgb,var(--kiln-shade)_8%,transparent)] dark:shadow-none ${className}`}
    >
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
        {/* The resting edge. */}
        <rect {...rect} stroke="color-mix(in srgb, var(--kiln-ink) 11%, transparent)" strokeWidth={1} />
        {/* The travelling light: currentColor, a soft grey in Light and near white with a glow in Dark. */}
        <g className="text-[color-mix(in_srgb,var(--kiln-ink)_32%,transparent)] dark:text-[color-mix(in_srgb,var(--kiln-ink)_85%,transparent)]">
          <motion.rect {...rect} stroke="currentColor" strokeWidth={3} strokeDasharray="12 88" strokeLinecap="round" className="opacity-0 dark:opacity-35" style={{ ...rect.style, strokeDashoffset: mid, filter: "blur(3px)" }} />
          <motion.rect {...rect} stroke="currentColor" strokeWidth={1} strokeDasharray="18 82" opacity={0.25} style={{ ...rect.style, strokeDashoffset: wide }} />
          <motion.rect {...rect} stroke="currentColor" strokeWidth={1} strokeDasharray="12 88" opacity={0.5} style={{ ...rect.style, strokeDashoffset: mid }} />
          <motion.rect {...rect} stroke="currentColor" strokeWidth={1} strokeDasharray="6 94" style={{ ...rect.style, strokeDashoffset: core }} />
        </g>
      </svg>

      <div
        className={`relative flex flex-col gap-6 ${
          centered ? "items-center px-6 py-14 text-center @2xl:gap-8 @2xl:px-10 @2xl:py-20" : "p-6 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-10 @2xl:p-10"
        }`}
      >
        <div className={`min-w-0 ${centered ? "max-w-[560px]" : "max-w-[520px]"}`}>
          {eyebrow && <p className="mb-2 text-label font-medium leading-5 text-ink-muted">{eyebrow}</p>}
          <H id={`${id}-title`} className="text-balance text-heading font-medium leading-[30px] tracking-[-0.022em] text-ink @2xl:text-display-sm @2xl:leading-[34px]">
            {title}
          </H>
          {description && <p className="mt-2 text-pretty text-body-lg leading-[22px] text-ink-muted">{description}</p>}
        </div>
        <div className={`flex shrink-0 flex-col gap-3 ${centered ? "self-stretch @md:items-center @md:self-auto" : ""}`}>
          <div className={`flex flex-col gap-3 @md:flex-row @md:items-center ${centered ? "@md:justify-center" : ""}`}>
            <Action a={primary} className={`${btn} group bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary`}>
              {primary.label}
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden className="transition-transform duration-200 rtl:-scale-x-100 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5" />
            </Action>
            {secondary && (
              <Action a={secondary} className={`${btn} bg-inset text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 dark:bg-float`}>
                {secondary.label}
              </Action>
            )}
          </div>
          {note && <p className={`text-label leading-5 text-ink-muted ${centered ? "text-center" : "@2xl:text-end"}`}>{note}</p>}
        </div>
      </div>
    </section>
  );
}
