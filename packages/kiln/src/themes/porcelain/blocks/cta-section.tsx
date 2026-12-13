/*!
 * Kiln · Porcelain · CTA section
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/cta-section/cta-section.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the centered layout is Kiln's CTA banner (its `align="center"` and `note`, folded in from here),
 * so a page has one closing call to action; the split layout's setup card is an exported part with your own steps;
 * benefit checks are neutral, not status green; the banner's open state is a value / defaultValue / onOpenChange pair;
 * no sample copy, faces or confirm-in-place label; Kiln's Button and Icon button; token utilities and container
 * queries instead of the CSS module; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ElementType, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { ArrowRight, Check, X } from "lucide-react";
import { durations, easings, springs } from "../../../core/motion.js";
import { SiteLink } from "../../../core/site-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { CtaBanner } from "../components/marketing/cta-banner.js";

export type CtaSectionVariant = "centered" | "split" | "banner";

export interface CtaSectionAction {
  /** e.g. "Start free trial". */
  label: string;
  /** e.g. "/signup". Without one it is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface CtaSectionProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** "centered": a closing section on one quiet card. "split": copy and benefits beside a visual. "banner": one line that can be dismissed. */
  variant?: CtaSectionVariant;
  /** A short line above the title, e.g. "Fieldnote for teams". Not shown in the banner. */
  eyebrow?: ReactNode;
  /** e.g. "Start planning in minutes". */
  title: ReactNode;
  /** One sentence, e.g. "Bring your team and ship the first project this week.". */
  description?: ReactNode;
  /** e.g. `{ label: "Start free trial", href: "/signup" }`. */
  primaryAction: CtaSectionAction;
  /** e.g. `{ label: "Talk to sales", href: "/sales" }`. Not shown in the banner. */
  secondaryAction?: CtaSectionAction | null;
  /** Fine print under the buttons, e.g. "No credit card required". Not shown in the banner. */
  note?: ReactNode;
  /** Short benefit lines in the split layout, e.g. ["Import from any tracker", "Cancel anytime"]. */
  points?: ReactNode[];
  /** The split layout's visual, e.g. `<CtaSectionSteps title="Northwind" steps={[…]} />` or a product shot. */
  visual?: ReactNode;
  /** In the banner, a close button that collapses it. */
  dismissible?: boolean;
  /** Whether the banner is shown (controlled). */
  open?: boolean;
  /** Whether the banner starts shown when uncontrolled (default true). */
  defaultOpen?: boolean;
  /** Called with false when the banner is dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** Names the banner's close button (default "Dismiss"). */
  dismissLabel?: string;
  /** Level of the title (default 2). */
  headingLevel?: 2 | 3;
}

export interface CtaSectionStepsProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** What is being set up, e.g. "Northwind". Its first letter makes the mark. */
  title: string;
  /** The steps, e.g. ["Create workspace", "Import 214 issues", "Invite 4 teammates"]. */
  steps: string[];
  /** Your mark instead of the letter tile, e.g. `<Logo />`. */
  mark?: ReactNode;
  /** The status while steps remain (default "Setting up"). */
  busyLabel?: string;
  /** The status once every step is done (default "Ready"). */
  doneLabel?: string;
  /** Ticks through the steps once it scrolls into view (default true). False shows them all done. */
  play?: boolean;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const LINK_LOOK = {
  primary: "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary hover:opacity-90",
  secondary: "bg-panel text-ink shadow-button hover:bg-inset dark:bg-float dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)]",
};
const LINK_SIZE = { sm: "h-8 gap-1.5 px-3 text-label leading-[18px]", lg: "h-10 gap-2 px-4 text-body-lg leading-5" };

function Action({ action, kind, size = "lg", arrow = false, className = "" }: { action: CtaSectionAction; kind: "primary" | "secondary"; size?: "sm" | "lg"; arrow?: boolean; className?: string }) {
  const icon = arrow && <ArrowRight aria-hidden size={16} strokeWidth={2} className="transition-transform duration-150 motion-safe:group-hover/action:translate-x-[3px]" />;
  if (!action.href)
    return (
      <Button size={size} variant={kind} trailingIcon={icon || undefined} onClick={action.onClick} className={`group/action ${className}`}>
        {action.label}
      </Button>
    );
  return (
    <SiteLink
      href={action.href}
      onClick={action.onClick}
      className={`group/action inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-medium transition-[opacity,background-color,transform] duration-150 motion-safe:active:scale-[0.97] ${LINK_SIZE[size]} ${focusRing} ${LINK_LOOK[kind]} ${className}`}
    >
      {action.label}
      {icon}
    </SiteLink>
  );
}

/** A setup card that ticks through its steps once it scrolls into view: an illustration, hidden from assistive tech. */
export function CtaSectionSteps({ title, steps, mark, busyLabel = "Setting up", doneLabel = "Ready", play = true, className = "", ...rest }: CtaSectionStepsProps) {
  const reduce = useReduceMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const total = steps.length;
  const [step, setStep] = useState(0);
  const shown = reduce || !play ? total : step;
  const done = shown === total;

  useEffect(() => {
    if (!inView || reduce || !play) return;
    const timers = steps.map((_, index) => window.setTimeout(() => setStep(index + 1), 520 + index * 620));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [inView, reduce, play, steps]);

  const swap = "col-start-1 row-start-1 transition-[opacity,transform,filter] duration-200 motion-reduce:transition-none";
  return (
    <div ref={ref} {...rest} aria-hidden className={`w-full max-w-[360px] overflow-hidden rounded-panel bg-panel shadow-floating dark:bg-float ${className}`}>
      <div className="flex items-center gap-2.5 px-[18px] pb-3.5 pt-4">
        {mark ?? <span className="grid size-7 shrink-0 place-items-center rounded-control-sm bg-contrast text-body font-medium text-on-contrast">{title.charAt(0)}</span>}
        <span className="min-w-0 truncate text-body font-medium leading-5 text-ink">{title}</span>
        <span className="ml-auto inline-grid justify-items-end text-caption leading-4">
          <span className={`${swap} text-ink-muted ${done ? "translate-y-1 opacity-0 blur-[2px]" : ""}`}>{busyLabel}</span>
          <span className={`${swap} font-medium text-positive-ink ${done ? "" : "translate-y-1 opacity-0 blur-[2px]"}`}>{doneLabel}</span>
        </span>
      </div>
      <div className="mx-[18px] h-0.5 overflow-hidden rounded-full bg-line">
        <span className="block h-full origin-left bg-positive transition-transform duration-500 ease-glide motion-reduce:transition-none" style={{ transform: `scaleX(${total ? shown / total : 0})` }} />
      </div>
      <ol className="m-0 grid list-none gap-0.5 px-2 pb-3 pt-2.5">
        {steps.map((label, index) => {
          const isDone = index < shown;
          const active = index === shown;
          return (
            <li
              key={label}
              className={`flex min-h-11 items-center gap-3 rounded-nested px-2.5 text-body leading-5 transition-colors duration-200 motion-reduce:transition-none ${active ? "bg-inset text-ink" : isDone ? "text-ink" : "text-ink-muted"}`}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors duration-200 motion-reduce:transition-none ${
                  isDone ? "border-solid border-positive bg-positive text-page" : active ? "border-solid border-ink-muted text-transparent" : "border-dashed border-line text-transparent"
                }`}
              >
                <Check size={12} strokeWidth={2.75} className={`transition-[transform,opacity] duration-300 ease-sway motion-reduce:transition-none ${isDone ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} />
              </span>
              <span className="min-w-0 truncate">{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * A call to action in three shapes: a centered closing section on a quiet card (Kiln's CTA banner), a split layout
 * with benefits beside a visual that rises into view, and a one-line banner that closes its gap when dismissed.
 */
export function CtaSection({
  variant = "centered",
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  note,
  points,
  visual,
  dismissible = false,
  open,
  defaultOpen = true,
  onOpenChange,
  dismissLabel = "Dismiss",
  headingLevel = 2,
  className = "",
  ...rest
}: CtaSectionProps) {
  const id = useId();
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as ElementType;
  const [shown, setShown] = useControllableState(open, defaultOpen, onOpenChange);

  if (variant === "centered")
    return (
      <div {...rest} className={`@container w-full ${className}`}>
        <CtaBanner
          align="center"
          eyebrow={eyebrow}
          title={title}
          description={description}
          primary={primaryAction}
          secondary={secondaryAction ?? undefined}
          note={note}
          headingLevel={headingLevel}
        />
      </div>
    );

  if (variant === "banner")
    return (
      <div {...rest} className={`@container w-full ${className}`}>
        <AnimatePresence initial={false}>
          {shown && (
            <motion.section
              key="banner"
              aria-labelledby={`${id}-title`}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0, transition: { height: springs.glide, opacity: { duration: durations.fast, ease: easings.out } } }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-4 rounded-panel bg-panel py-2.5 pl-5 pr-2.5 shadow-[inset_0_0_0_1px_var(--kiln-line)] dark:bg-float @max-[560px]:flex-col @max-[560px]:items-start @max-[560px]:p-4">
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <Heading id={`${id}-title`} className="m-0 text-body font-medium leading-[22px] text-ink">
                    {title}
                  </Heading>
                  {description && <p className="m-0 text-body leading-[22px] text-ink-muted">{description}</p>}
                </div>
                <div className="flex flex-none items-center gap-1 @max-[560px]:w-full @max-[560px]:justify-between">
                  <Action action={primaryAction} kind="primary" size="sm" arrow />
                  {dismissible && (
                    <IconButton aria-label={dismissLabel} size="sm" onClick={() => setShown(false)}>
                      <X strokeWidth={1.75} />
                    </IconButton>
                  )}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    );

  return (
    <div {...rest} className={`@container w-full ${className}`}>
      <section
        aria-labelledby={`${id}-title`}
        className="mx-auto grid max-w-[1120px] items-center gap-10 px-8 py-16 @min-[861px]:grid-cols-2 @min-[861px]:gap-16 @min-[861px]:py-24 @max-[560px]:px-4 @max-[560px]:py-12"
      >
        <div className="grid justify-items-start gap-4">
          {eyebrow && <p className="m-0 -mb-1 text-label font-medium leading-5 text-ink-muted">{eyebrow}</p>}
          <Heading id={`${id}-title`} className="m-0 text-balance text-[clamp(1.875rem,1rem+3.4cqi,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
            {title}
          </Heading>
          {description && <p className="m-0 text-pretty text-lead leading-[26px] text-ink-muted @min-[561px]:text-title-sm @min-[561px]:leading-7">{description}</p>}
          {points && points.length > 0 && (
            <ul className="m-0 mt-2 grid list-none gap-2.5 p-0">
              {points.map((point, index) => (
                <li key={index} className="flex items-center gap-3 text-body leading-5 text-ink-muted">
                  <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-tint text-ink">
                    <Check size={12} strokeWidth={2.5} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-3 @max-[560px]:w-full @max-[560px]:flex-col">
            <Action action={primaryAction} kind="primary" arrow className="@max-[560px]:w-full" />
            {secondaryAction && <Action action={secondaryAction} kind="secondary" className="@max-[560px]:w-full" />}
          </div>
          {note && <p className="m-0 text-label leading-5 text-ink-muted">{note}</p>}
        </div>
        {visual && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.48, ease: easings.out }}
            className="grid min-h-[320px] min-w-0 place-items-center rounded-panel-lg bg-inset p-8 shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] @min-[861px]:min-h-[380px] @max-[560px]:p-5"
          >
            {visual}
          </motion.div>
        )}
      </section>
    </div>
  );
}
