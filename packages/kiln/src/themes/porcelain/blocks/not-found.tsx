/*!
 * Kiln · Porcelain · Not found
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/not-found/shared.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/not-found/glitch.tsx, magnetic.tsx,
 * spotlight.tsx, stacked.tsx and terminal.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the five pages are one block with a `variant`; the heading is the title (with the code for screen
 * readers) and every big code is decoration; Porcelain tokens in place of the fixed reds, cyans and near-blacks (the
 * glitch ghosts use the critical and signal colours, the spotlight and terminal sit on the spotlight surface, the
 * terminal's error is marked by a critical rule so its text keeps AA contrast); Kiln's Magnetic for the magnetic
 * letters; a plain per-letter fade for the terminal's typing instead of beUI's TextReveal, each line also given whole
 * to screen readers; the actions are props, links or buttons, and the second one is optional; no i18n provider (every
 * string is a prop); the scramble, fan, spotlight and typing only with motion allowed, and the hover effects only
 * with a fine pointer; Kiln's springs.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import { useEffect, useId, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { useHoverCapable } from "../../../core/media.js";
import { durations, springs } from "../../../core/motion.js";
import { Magnetic } from "../components/effects/magnetic.js";
import { fillLabel } from "../../../core/controls.js";
import type { HeadingLevel } from "./parts.js";

export type NotFoundVariant = "glitch" | "magnetic" | "spotlight" | "stacked" | "terminal";

export interface NotFoundAction {
  /** The text, e.g. "Back home". */
  label: string;
  /** Makes it a link, e.g. "/". */
  href?: string;
  /** Called on click, for a button or alongside the link. */
  onClick?: () => void;
}

/** Every word the page writes itself, for translation. */
export interface NotFoundLabels {
  /** Read before the title: "Error {code}:". */
  error: string;
  /** The terminal's reply to the failed `cd`: "cd: no such file or directory: {path}". */
  noSuchPath: string;
}

const DEFAULT_LABELS: NotFoundLabels = {
  error: "Error {code}:",
  noSuchPath: "cd: no such file or directory: {path}",
};

export interface NotFoundProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** How the code is drawn: scrambling letters, magnetic letters, a spotlight, a fanned deck or a terminal (default "glitch"). */
  variant?: NotFoundVariant;
  /** The status code, drawn large, e.g. "404" or "410". */
  code?: string;
  /** The heading (default "Page not found"). */
  title?: ReactNode;
  /** A line under it, e.g. "The page you’re looking for moved, vanished, or never existed." */
  description?: ReactNode;
  /** The main way out (default `{ label: "Back home", href: "/" }`). */
  primaryAction?: NotFoundAction;
  /** A second way out, e.g. `{ label: "Search the docs", href: "/docs" }`. */
  secondaryAction?: NotFoundAction;
  /** Heading level for the title (default 2; a page's only heading usually wants an h1 around it, so pass 2 inside one). */
  headingLevel?: HeadingLevel;
  /** The caption on the stacked card (default "out of the deck"). */
  caption?: ReactNode;
  /** The path the terminal tries to open (default "/page"), e.g. "/pricing/2024". */
  path?: string;
  /** The folder in the terminal's title bar (default "~/site"). */
  cwd?: string;
  /** Fill the viewport with no frame, for a block that is the whole page. */
  fullScreen?: boolean;
  /** Content under the actions, e.g. a search field or a support link. */
  footer?: ReactNode;
  /** Replaces the words the page writes itself, e.g. `{ error: "Fehler {code}:" }`. */
  labels?: Partial<NotFoundLabels>;
  className?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$?/\\";
const SCRAMBLE_MS = 700;
const TICK_MS = 45;
const DEFAULT_ACTION: NotFoundAction = { label: "Back home", href: "/" };

/** The code, scrambling each character once before it settles. The first paint and reduced motion show the real code. */
function Scramble({ text, reduce }: { text: string; reduce: boolean }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    setShown(text);
    if (reduce || typeof requestAnimationFrame === "undefined") return;
    const chars = [...text];
    const start = performance.now();
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      if (now - last >= TICK_MS) {
        last = now;
        const settled = Math.floor(Math.min((now - start) / SCRAMBLE_MS, 1) * chars.length);
        setShown(chars.map((ch, i) => (i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      }
      if (now - start < SCRAMBLE_MS) raf = requestAnimationFrame(loop);
      else setShown(text);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [text, reduce]);
  return <span className="tabular-nums">{shown}</span>;
}

function Glitch({ code, reduce, hover }: { code: string; reduce: boolean; hover: boolean }) {
  const ghost =
    "pointer-events-none absolute inset-0 opacity-0 mix-blend-multiply transition-[transform,opacity] duration-150 ease-out group-hover:opacity-70 dark:mix-blend-screen";
  return (
    <div aria-hidden className="group relative select-none font-mono text-[clamp(4.5rem,22cqi,10rem)] font-semibold leading-none tracking-tighter text-ink">
      {hover && !reduce && (
        <>
          <span className={`${ghost} text-critical group-hover:translate-x-[3px]`}>
            <Scramble text={code} reduce={reduce} />
          </span>
          <span className={`${ghost} text-signal group-hover:-translate-x-[3px]`}>
            <Scramble text={code} reduce={reduce} />
          </span>
        </>
      )}
      <span className="relative">
        <Scramble text={code} reduce={reduce} />
      </span>
    </div>
  );
}

function MagneticCode({ code }: { code: string }) {
  return (
    <div aria-hidden className="flex select-none items-center justify-center text-[clamp(4.5rem,22cqi,11rem)] font-semibold leading-none tracking-tighter text-ink">
      {[...code].map((ch, i) => (
        <Magnetic key={i} strength={0.6} className={i > 0 ? "-ms-2" : ""}>
          <span className="inline-block px-1 tabular-nums">{ch}</span>
        </Magnetic>
      ))}
    </div>
  );
}

function Spotlight({ code, enabled }: { code: string; enabled: boolean }) {
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  // The mask only reads alpha: the colour is a stand-in for "fully shown".
  const mask = useMotionTemplate`radial-gradient(220px circle at ${mx}% ${my}%, black 25%, transparent 72%)`;
  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mx.set(((event.clientX - rect.left) / rect.width) * 100);
    my.set(((event.clientY - rect.top) / rect.height) * 100);
  };
  const size = "text-[clamp(4.5rem,20cqi,10rem)] font-semibold leading-none tracking-tighter";
  return (
    <div
      aria-hidden
      onMouseMove={onMove}
      className="relative isolate flex aspect-video w-full max-w-xl select-none items-center justify-center overflow-hidden rounded-panel-lg bg-spotlight shadow-resting"
    >
      <span className={`${size} text-on-spotlight/10`}>{code}</span>
      <motion.span
        style={enabled ? { WebkitMaskImage: mask, maskImage: mask } : undefined}
        className={`absolute ${size} ${enabled ? "text-on-spotlight" : "text-on-spotlight/90"}`}
      >
        {code}
      </motion.span>
    </div>
  );
}

function Stacked({ code, caption, interactive, reduce }: { code: string; caption: ReactNode; interactive: boolean; reduce: boolean }) {
  const card = "absolute inset-0 rounded-panel-lg bg-panel shadow-resting dark:bg-float";
  const spring = reduce ? { duration: 0 } : springs.glide;
  return (
    <motion.div aria-hidden initial="rest" animate="rest" whileHover={interactive ? "fan" : undefined} className="relative h-44 w-64 max-w-full select-none">
      <motion.div variants={{ rest: { rotate: 0, x: 0, y: 0 }, fan: { rotate: -9, x: -28, y: 8 } }} transition={spring} className={card} />
      <motion.div variants={{ rest: { rotate: 0, x: 0, y: 0 }, fan: { rotate: 9, x: 28, y: 8 } }} transition={spring} className={card} />
      <motion.div
        variants={{ rest: { y: 0 }, fan: { y: -6 } }}
        transition={spring}
        className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-panel-lg bg-panel shadow-floating dark:bg-float"
      >
        <span className="text-[clamp(3.5rem,14cqi,5rem)] font-semibold leading-none tracking-tighter tabular-nums text-ink">{code}</span>
        <span className="text-caption font-medium uppercase tracking-wide text-ink-muted">{caption}</span>
      </motion.div>
    </motion.div>
  );
}

/** One terminal line, typed out letter by letter; screen readers get it whole. */
function Typed({ text, delay, stagger, reduce }: { text: string; delay: number; stagger: number; reduce: boolean }) {
  if (reduce) return <>{text}</>;
  return (
    <>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden
        initial="hidden"
        animate="shown"
        variants={{ hidden: {}, shown: { transition: { delayChildren: delay, staggerChildren: stagger } } }}
      >
        {[...text].map((ch, i) => (
          <motion.span key={i} variants={{ hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: durations.fast } } }}>
            {ch}
          </motion.span>
        ))}
      </motion.span>
    </>
  );
}

function Terminal({ code, path, cwd, reduce, noSuchPath }: { code: string; path: string; cwd: string; reduce: boolean; noSuchPath: string }) {
  return (
    <div className="w-full max-w-md overflow-hidden rounded-panel bg-spotlight text-start text-on-spotlight shadow-floating">
      <div aria-hidden className="flex items-center gap-1.5 border-b border-on-spotlight/10 px-4 py-3">
        <span className="size-3 rounded-full bg-critical" />
        <span className="size-3 rounded-full bg-caution" />
        <span className="size-3 rounded-full bg-positive" />
        <span className="ms-2 text-caption leading-4 text-on-spotlight/60">{cwd}</span>
      </div>
      <div className="space-y-1.5 p-4 font-mono text-label leading-6">
        <p className="text-on-spotlight/80">
          <Typed text={`$ cd ${path}`} delay={0} stagger={0.018} reduce={reduce} />
        </p>
        <p className="-ms-2.5 border-s-2 border-critical ps-2 [overflow-wrap:anywhere]">
          <Typed text={fillLabel(noSuchPath, { path })} delay={0.45} stagger={0.012} reduce={reduce} />
        </p>
        <p className="flex items-center text-on-spotlight/80">
          <span>
            <Typed text={`$ status ${code}`} delay={1.1} stagger={0.018} reduce={reduce} />
          </span>
          <span aria-hidden className={`ms-1 inline-block h-[1.1em] w-[0.55ch] translate-y-[0.06em] bg-on-spotlight/80 ${reduce ? "" : "animate-pulse"}`} />
        </p>
      </div>
    </div>
  );
}

function ActionLink({ action, primary }: { action: NotFoundAction; primary: boolean }) {
  const reduce = useReduceMotion();
  const hover = useHoverCapable();
  const skin = useSkin("button", primary ? "primary" : "secondary");
  const look = primary
    ? "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary hover:before:bg-on-contrast hover:before:opacity-[0.08]"
    : "bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 hover:before:bg-ink hover:before:opacity-[0.04]";
  const className = `relative isolate inline-flex h-10 select-none items-center justify-center whitespace-nowrap rounded-full px-5 text-body font-medium leading-5 before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity ${look} ${focusRing}`;
  const press = {
    whileTap: reduce || skin ? undefined : { scale: 0.96 },
    whileHover: reduce || !hover || skin ? undefined : { scale: 1.02 },
    transition: springs.snap,
  };
  return action.href ? (
    <motion.a href={action.href} onClick={action.onClick} className={className} {...skin?.host} {...press}>
      {skin?.layer}
      {action.label}
    </motion.a>
  ) : (
    <motion.button type="button" onClick={action.onClick} className={className} {...skin?.host} {...press}>
      {skin?.layer}
      {action.label}
    </motion.button>
  );
}

/**
 * A page for a missing route: the status code drawn large, a title and a line, and one or two ways out. The code comes
 * five ways: letters that scramble into place, letters that lean toward the pointer, a spotlight that follows it, a
 * deck of cards that fans out, or a terminal that types out the failed `cd`.
 */
export function NotFound({
  variant = "glitch",
  code = "404",
  title = "Page not found",
  description = "The page you’re looking for moved, vanished, or never existed.",
  primaryAction = DEFAULT_ACTION,
  secondaryAction,
  headingLevel = 2,
  caption = "out of the deck",
  path = "/page",
  cwd = "~/site",
  fullScreen = false,
  footer,
  labels,
  className = "",
  ...rest
}: NotFoundProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const reduce = useReduceMotion();
  const hover = useHoverCapable();

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`@container w-full min-w-0 text-ink ${fullScreen ? "min-h-dvh bg-page kiln-glass-canvas" : "rounded-panel-lg bg-panel kiln-glass-panel shadow-resting"} ${className}`}
      {...rest}
    >
      <div
        className={`flex w-full flex-col items-center justify-center gap-8 px-4 py-12 text-center @md:px-8 ${fullScreen ? "min-h-dvh" : "min-h-[420px]"}`}
      >
        {variant === "glitch" && <Glitch code={code} reduce={reduce} hover={hover} />}
        {variant === "magnetic" && <MagneticCode code={code} />}
        {variant === "spotlight" && <Spotlight code={code} enabled={hover && !reduce} />}
        {variant === "stacked" && <Stacked code={code} caption={caption} interactive={hover && !reduce} reduce={reduce} />}
        {variant === "terminal" && <Terminal code={code} path={path} cwd={cwd} reduce={reduce} noSuchPath={t.noSuchPath} />}

        <div className="flex flex-col items-center gap-2">
          <Heading id={`${id}-title`} className="text-balance text-title-sm font-medium leading-6 tracking-[-0.01em] text-ink">
            <span className="sr-only">{fillLabel(t.error, { code })}</span> {title}
          </Heading>
          {description && <p className="max-w-sm text-pretty text-body leading-5 text-ink-muted">{description}</p>}
        </div>

        {(primaryAction || secondaryAction) && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {primaryAction && <ActionLink action={primaryAction} primary />}
            {secondaryAction && <ActionLink action={secondaryAction} primary={false} />}
          </div>
        )}
        {footer && <div className="text-label leading-5 text-ink-muted">{footer}</div>}
      </div>
    </section>
  );
}
