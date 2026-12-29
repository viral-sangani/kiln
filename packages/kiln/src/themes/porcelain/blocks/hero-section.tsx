/*!
 * Kiln · Porcelain · Hero section
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/hero-section/hero-content.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/hero-section/hero-section.tsx, hero-lumen.tsx,
 * hero-cadence.tsx and hero-motion.ts @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: one component for your own content in Arc's three layouts, without its designed sample products
 * (the revenue dashboard, the workflow graph and the brand row with real logos); the tilted product window, the
 * customer row and the dot grid are props for your own media, names and logos; the WebGL colour mesh is left out (no
 * decorative colour in Porcelain), with a token dot grid or a neutral glow instead; Kiln's Button and Copy button,
 * and no confirm-in-place label; token utilities and container queries; the shared reduced-motion hook.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import { type ComponentProps, type ElementType, type MouseEvent, type ReactNode } from "react";
import { motion, type Transition, type Variants } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { easings, durations } from "../../../core/motion.js";
import { SiteLink } from "../../../core/site-blocks.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { Button } from "../components/actions/button.js";
import { CopyButton, type CopyButtonLabels } from "../components/actions/copy-button.js";
import { BrandMark } from "../components/data-display/brand-mark.js";

export type HeroSectionVariant = "centered" | "split" | "minimal";
export type HeroSectionBackdrop = "plain" | "dots" | "glow";

export interface HeroSectionAction {
  /** e.g. "Start free trial". */
  label: string;
  /** e.g. "/signup". Without one it is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Opens in a new tab and shows an outward arrow. */
  external?: boolean;
}

export interface HeroSectionInstall {
  /** e.g. "pnpm add @fieldnote/sdk". */
  command: string;
  /** Names the copy button, e.g. "Copy install command" (the default). */
  copyLabel?: string;
}

export interface HeroSectionLogo {
  /** e.g. "Northwind". Written beside the mark. */
  name: string;
  /** The customer's logo, e.g. `<NorthwindLogo />`. Without one a letter tile stands in. */
  logo?: ReactNode;
}

export interface HeroSectionProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** "centered": copy over your media, which settles from a tilt and fades out at the bottom. "split": copy beside the media. "minimal": large type, the actions to the side. */
  variant?: HeroSectionVariant;
  /** A line above the title, e.g. `<AnnouncementPill tag="New" href="/changelog">Recurring tasks are here</AnnouncementPill>`. */
  announcement?: ReactNode;
  /** The headline, e.g. "Plan the week before it plans you". */
  title: ReactNode;
  /** One or two sentences under it. */
  description?: ReactNode;
  /** e.g. `{ label: "Start free trial", href: "/signup" }`. */
  primaryAction?: HeroSectionAction | null;
  /** e.g. `{ label: "Book a demo", href: "/demo" }`. */
  secondaryAction?: HeroSectionAction | null;
  /** An install line with a copy button, e.g. `{ command: "pnpm add @fieldnote/sdk" }`. */
  install?: HeroSectionInstall | null;
  /** Fine print under the actions, e.g. "Free for 14 days. No card needed.". */
  note?: ReactNode;
  /** Small facts in a row under the copy, e.g. ["v3.2", "MIT license", "12 kB"]. */
  meta?: ReactNode[];
  /** Your product shot, e.g. `<HeroSectionWindow url="app.fieldnote.so"><Dashboard /></HeroSectionWindow>`. Not shown in the minimal layout. */
  media?: ReactNode;
  /** In the centered layout, fade the media out toward the bottom edge, like a window that runs off the screen (default true). */
  mediaFade?: boolean;
  /** Customers or partners in a row, e.g. `[{ name: "Northwind", logo: <NorthwindLogo /> }]`. */
  logos?: HeroSectionLogo[];
  /** The line above the logos, e.g. "Teams at these companies plan with Fieldnote". */
  logosLabel?: string;
  /** Behind the hero: plain page (default), a dot grid that fades out, or a soft neutral glow. */
  backdrop?: HeroSectionBackdrop;
  /** At least one screen tall (the small viewport unit, so mobile browser bars never cover it). */
  fullHeight?: boolean;
  /** Plays the entrance once on mount (default true). */
  animateIn?: boolean;
  /** Level of the title (default 1: a page's hero is usually its only h1). */
  headingLevel?: 1 | 2 | 3 | 4;
  /** Replaces the words the hero writes itself, e.g. `{ customers: "Kunden" }`. */
  labels?: Partial<HeroSectionLabels>;
  /** Replaces the install line's copy button words, e.g. `{ copy: "Kopieren" }`. */
  copyLabels?: CopyButtonLabels;
}

/** Every word the hero writes itself, for translation. */
export interface HeroSectionLabels {
  /** Read after an external action: "(opens in a new tab)". */
  opensInNewTab: string;
  /** Names the install line's copy button when `install.copyLabel` is not set: "Copy install command". */
  copyInstall: string;
  /** Names the logos when `logosLabel` is not set: "Customers". */
  customers: string;
}

const DEFAULT_LABELS: HeroSectionLabels = {
  opensInNewTab: "(opens in a new tab)",
  copyInstall: "Copy install command",
  customers: "Customers",
};

export interface HeroSectionWindowProps extends ComponentProps<"div"> {
  /** The address in the window's bar, e.g. "app.fieldnote.so/inbox". */
  url?: string;
  /** Names the window for screen readers, e.g. "Fieldnote inbox, sample data". Without it the window is presentational. */
  label?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const LINK_LOOK = {
  primary: "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary hover:opacity-90",
  secondary: "bg-panel text-ink shadow-button hover:bg-inset dark:bg-float dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)]",
};
const BACKDROPS: Record<Exclude<HeroSectionBackdrop, "plain">, string> = {
  dots: "bg-[radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--kiln-ink)_14%,transparent)_1px,transparent_1.5px)] bg-[size:20px_20px] [mask-image:radial-gradient(70%_70%_at_50%_40%,black_30%,transparent_85%)]",
  glow: "bg-[radial-gradient(60%_55%_at_50%_0%,color-mix(in_srgb,var(--kiln-ink)_7%,transparent),transparent_70%)]",
};

function Action({ action, kind, opensInNewTab }: { action: HeroSectionAction; kind: "primary" | "secondary"; opensInNewTab: string }) {
  const skin = useSkin("button", kind);
  const icon = action.external ? (
    <ArrowUpRight aria-hidden size={16} strokeWidth={1.75} />
  ) : kind === "primary" ? (
    <ArrowRight aria-hidden size={16} strokeWidth={1.75} className="transition-transform duration-150 motion-safe:group-hover/action:translate-x-0.5 rtl:-scale-x-100 rtl:motion-safe:group-hover/action:-translate-x-0.5" />
  ) : null;
  if (!action.href)
    return (
      <Button size="lg" variant={kind} trailingIcon={icon} onClick={action.onClick} className="group/action @max-[560px]:flex-1">
        {action.label}
      </Button>
    );
  return (
    <SiteLink
      {...skin?.host}
      href={action.href}
      external={action.external}
      onClick={action.onClick}
      className={`group/action inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-body-lg font-medium leading-5 transition-[opacity,background-color,transform] duration-150 motion-safe:active:scale-[0.97] @max-[560px]:flex-1 ${focusRing} ${LINK_LOOK[kind]}`}
    >
      {skin?.layer}
      {action.label}
      {icon}
      {action.external && <span className="sr-only"> {opensInNewTab}</span>}
    </SiteLink>
  );
}

/**
 * A browser window around your product shot: a bar with three dots and the address, and a rounded, lifted frame. It is
 * a size container, so the shot inside can use container queries (`@max-[640px]:hidden`) against the window's width.
 */
export function HeroSectionWindow({ url, label, children, className = "", ...rest }: HeroSectionWindowProps) {
  return (
    <div {...rest} role={label ? "group" : undefined} aria-label={label} className={`@container overflow-hidden rounded-panel bg-panel text-start shadow-floating dark:bg-float ${className}`}>
      <div aria-hidden className="kiln-glass-bar relative flex h-10 items-center justify-center border-b border-line-soft bg-inset">
        <span className="absolute start-4 flex gap-1.5">
          <i className="size-2.5 rounded-full bg-rail" />
          <i className="size-2.5 rounded-full bg-rail" />
          <i className="size-2.5 rounded-full bg-rail" />
        </span>
        {url && <span className="max-w-[60%] truncate rounded-control-xs bg-panel px-3.5 py-0.5 text-caption leading-[18px] text-ink-faint shadow-hairline dark:bg-float">{url}</span>}
      </div>
      {children}
    </div>
  );
}

/**
 * A landing page hero in three layouts: copy over a product shot that settles from a tilt and fades out at the bottom,
 * copy beside the shot, and large type with the actions to the side. Announcement, actions, an install line with copy,
 * fine print, facts and a customer row are all optional; the parts rise in once, in reading order.
 */
export function HeroSection({
  variant = "centered",
  announcement,
  title,
  description,
  primaryAction,
  secondaryAction,
  install,
  note,
  meta,
  media,
  mediaFade = true,
  logos,
  logosLabel,
  backdrop = "plain",
  fullHeight = false,
  animateIn = true,
  headingLevel = 1,
  labels,
  copyLabels,
  className = "",
  ...rest
}: HeroSectionProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as ElementType;
  const centered = variant === "centered";
  const minimal = variant === "minimal";
  const split = variant === "split";

  // Reduced motion: no rise, no blur and no tilt; the parts only fade, quickly.
  const group: Variants = { hidden: {}, shown: { transition: { staggerChildren: reduce ? 0 : 0.08, delayChildren: 0.04 } } };
  const riseAfter = (delay: number): Variants =>
    reduce
      ? { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: durations.base } } }
      : { hidden: { opacity: 0, y: 12, filter: "blur(4px)" }, shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.64, ease: easings.out, delay } } };
  const rise = riseAfter(0);
  const initial = animateIn ? "hidden" : false;

  const actions = (primaryAction || secondaryAction) && (
    <div className={`flex flex-wrap gap-3 @max-[560px]:w-full ${centered ? "justify-center" : ""}`}>
      {primaryAction && <Action action={primaryAction} kind="primary" opensInNewTab={t.opensInNewTab} />}
      {secondaryAction && <Action action={secondaryAction} kind="secondary" opensInNewTab={t.opensInNewTab} />}
    </div>
  );
  const noteNode = note && <p className="m-0 text-body leading-5 text-ink-faint">{note}</p>;
  const installNode = install && (
    <div className="flex h-10 w-full max-w-[440px] items-center gap-2 rounded-control bg-panel ps-4 pe-1 text-start shadow-control dark:bg-float">
      <span aria-hidden className="font-mono text-label text-ink-faint">
        $
      </span>
      <code className="min-w-0 flex-1 truncate font-mono text-label leading-5 text-ink">{install.command}</code>
      <CopyButton value={install.command} aria-label={install.copyLabel ?? t.copyInstall} labels={copyLabels} />
    </div>
  );
  const metaNode = meta && meta.length > 0 && (
    <ul className={`m-0 mt-2 flex list-none flex-wrap gap-x-5 gap-y-2 border-t border-line-soft p-0 pt-5 text-body leading-5 text-ink-faint ${centered ? "justify-center" : ""}`}>
      {meta.map((entry, index) => (
        <li key={index}>{entry}</li>
      ))}
    </ul>
  );
  const logosNode = logos && logos.length > 0 && (
    <motion.div variants={rise} className={`grid gap-5 ${minimal ? "border-t border-line-soft pt-6" : "mt-6"} ${centered ? "justify-items-center text-center" : ""}`}>
      {logosLabel && <p className="m-0 text-body leading-5 text-ink-faint">{logosLabel}</p>}
      <ul
        aria-label={logosLabel ?? t.customers}
        className={`m-0 flex list-none flex-wrap gap-x-8 gap-y-4 p-0 ${minimal ? "justify-between" : centered ? "justify-center" : ""}`}
      >
        {logos.map((entry) => (
          <li key={entry.name} className="inline-flex items-center gap-2 text-body-lg font-medium leading-6 text-ink-muted">
            <BrandMark name={entry.name} logo={entry.logo} size={20} />
            {entry.name}
          </li>
        ))}
      </ul>
    </motion.div>
  );

  const titleSize = minimal ? "max-w-[14ch] text-[clamp(2.75rem,1rem+7cqi,6rem)]" : `${centered ? "max-w-[16ch]" : "max-w-[18ch]"} text-[clamp(2.25rem,1.3rem+4.4cqi,4.25rem)]`;
  const titleNode = (
    <motion.div variants={rise}>
      <Heading className={`m-0 text-balance font-semibold leading-[1.04] tracking-[-0.035em] text-ink ${titleSize}`}>{title}</Heading>
    </motion.div>
  );
  const descriptionNode = description && (
    <motion.p variants={rise} className={`m-0 max-w-[560px] text-pretty text-lead leading-[26px] text-ink-muted @min-[561px]:text-title-sm @min-[561px]:leading-7`}>
      {description}
    </motion.p>
  );

  const tiltIn: Transition = reduce ? { duration: durations.slow } : { duration: 1.1, ease: easings.out, delay: 0.32 };

  return (
    <section
      {...rest}
      className={`@container relative isolate overflow-clip bg-page kiln-glass-canvas text-ink ${fullHeight ? "flex min-h-svh flex-col" : ""} ${className}`}
    >
      {backdrop !== "plain" && <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 ${BACKDROPS[backdrop]}`} />}

      {minimal ? (
        <motion.div
          variants={group}
          initial={initial}
          animate="shown"
          className={`mx-auto grid w-full max-w-[1320px] gap-10 px-10 pb-10 pt-[clamp(72px,12svh,128px)] @max-[560px]:gap-6 @max-[560px]:px-4 @max-[560px]:pb-6 @max-[560px]:pt-16 ${fullHeight ? "flex-1 grid-rows-[1fr_auto_auto_1fr_auto]" : ""}`}
        >
          <div className={`grid gap-5 ${fullHeight ? "row-start-2" : ""}`}>
            {announcement && <motion.div variants={rise}>{announcement}</motion.div>}
            {titleNode}
          </div>
          <div className={`grid items-end gap-x-16 gap-y-8 @min-[801px]:grid-cols-[minmax(0,1fr)_auto] ${fullHeight ? "row-start-3" : ""}`}>
            <div className="grid gap-5">
              {descriptionNode}
              {(installNode || metaNode) && (
                <motion.div variants={rise} className="grid gap-3">
                  {installNode}
                  {metaNode}
                </motion.div>
              )}
            </div>
            {(actions || noteNode) && (
              <motion.div variants={rise} className="grid justify-items-start gap-3 @min-[801px]:justify-items-end @max-[560px]:w-full">
                {actions}
                {noteNode}
              </motion.div>
            )}
          </div>
          {logosNode && <div className={fullHeight ? "row-start-5" : ""}>{logosNode}</div>}
        </motion.div>
      ) : (
        <div
          className={`mx-auto grid w-full max-w-[1200px] px-10 py-24 @max-[560px]:px-4 @max-[560px]:py-16 ${
            split && media ? "items-center gap-10 @min-[801px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @min-[801px]:gap-12" : ""
          } ${centered && media ? "pb-0 @max-[560px]:pb-0" : ""} ${fullHeight ? "flex-1 content-center" : ""}`}
        >
          <motion.div
            variants={group}
            initial={initial}
            animate="shown"
            className={`grid grid-cols-[minmax(0,1fr)] gap-5 ${centered ? "mx-auto max-w-[760px] justify-items-center text-center" : "justify-items-start text-start"}`}
          >
            {announcement && <motion.div variants={rise}>{announcement}</motion.div>}
            {titleNode}
            {descriptionNode}
            {actions && (
              <motion.div variants={rise} className={`mt-3 flex ${centered ? "justify-center" : ""} @max-[560px]:w-full`}>
                {actions}
              </motion.div>
            )}
            {noteNode && <motion.div variants={rise}>{noteNode}</motion.div>}
            {installNode && (
              <motion.div variants={rise} className={`flex w-full ${centered ? "justify-center" : ""}`}>
                {installNode}
              </motion.div>
            )}
            {metaNode && (
              <motion.div variants={rise} className="justify-self-stretch">
                {metaNode}
              </motion.div>
            )}
            {logosNode}
          </motion.div>

          {media && split && (
            <motion.div variants={riseAfter(0.24)} initial={initial} animate="shown" className="min-w-0">
              {media}
            </motion.div>
          )}

          {media && centered && (
            // The stage is the visible crop: the media rises in and settles from a tilt, and the mask fades its bottom into the page.
            <motion.div
              initial={animateIn ? (reduce ? { opacity: 0 } : { opacity: 0, y: 56 }) : false}
              animate={{ opacity: 1, y: 0 }}
              transition={tiltIn}
              className={`mt-14 min-w-0 [perspective:2200px] [perspective-origin:50%_0%] @max-[560px]:mt-10 ${mediaFade ? "[mask-image:linear-gradient(to_bottom,black_62%,transparent)]" : "pb-16"}`}
            >
              <motion.div
                initial={animateIn && !reduce ? { rotateX: 22, scale: 0.94 } : false}
                animate={{ rotateX: 0, scale: 1 }}
                transition={reduce ? { duration: 0 } : { duration: 1.5, ease: easings.out, delay: 0.36 }}
                className="origin-top"
              >
                {media}
              </motion.div>
            </motion.div>
          )}
        </div>
      )}
    </section>
  );
}
