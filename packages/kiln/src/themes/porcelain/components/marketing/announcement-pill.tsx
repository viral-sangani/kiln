/*!
 * Kiln · Porcelain · Announcement pill
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/announcement-pill.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: native props and a ref on the root, words in `labels`, a mirrored arrow in right-to-left pages.
 */
"use client";

import { useLayoutEffect, useRef, useState, type HTMLAttributes, type MouseEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

/** Every word the pill writes itself. */
export const announcementPillLabels = {
  /** The tag, unless `tag` says otherwise. */
  tag: "New",
  /** Read after a link that opens a new tab. */
  newTab: " (opens in a new tab)",
};

export type AnnouncementPillLabels = typeof announcementPillLabels;

type Native = Omit<HTMLAttributes<HTMLElement>, "children" | "onClick" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface AnnouncementPillProps extends Native {
  /** The announcement line. When it changes (a string), the old line rolls up and the pill eases to the new width. */
  children: ReactNode;
  /** The dark tag before the line, e.g. "Beta". Default `labels.tag` ("New"); `false` hides it. */
  tag?: ReactNode | false;
  /** Renders a link; without it the pill is a button (with `onClick`) or plain text. */
  href?: string;
  /** The link's target, e.g. "_blank". */
  target?: string;
  /** The link's rel; "noreferrer" by default for a new tab. */
  rel?: string;
  /** Makes the pill a button when there is no `href`. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Hide the trailing arrow. */
  arrow?: boolean;
  /** Replace any built-in word. */
  labels?: Partial<AnnouncementPillLabels>;
  /** The root: a link, a button or a paragraph. */
  ref?: Ref<HTMLElement>;
}

const spring = springs.glide;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const keyOf = (node: ReactNode, fallback: string) => (typeof node === "string" || typeof node === "number" ? String(node) : fallback);

/**
 * Rolls its content when `rollKey` changes: the old copy rises out, the new one rises in, and the clipped box springs
 * to the new width (it follows an invisible copy of the current content). While it rolls the text is clipped, not
 * ellipsized, so a longer line never shows "…" while the box catches up; once settled, `truncate` covers a pill held
 * narrower by its max width.
 */
function Roll({ children, rollKey, reduce, className, truncate = false }: { children: ReactNode; rollKey: string; reduce: boolean; className: string; truncate?: boolean }) {
  const sizer = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);

  useLayoutEffect(() => {
    const el = sizer.current;
    if (!el) return;
    // Rounded up, so a fractional text width never leaves the settled line a hair short (and ellipsized). The computed
    // width is the layout width, so a scale transform on an ancestor (a zoomed modal, a scaled card) doesn't shrink it.
    const measure = () => setWidth(Math.ceil(parseFloat(getComputedStyle(el).width) || 0));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rollKey]);

  return (
    <motion.span
      className="relative block min-w-0 overflow-hidden"
      initial={false}
      animate={width === null ? undefined : { width }}
      transition={reduce ? { duration: 0 } : spring}
      onAnimationStart={() => setRolling(true)}
      onAnimationComplete={() => setRolling(false)}
    >
      <span ref={sizer} aria-hidden className={`invisible absolute start-0 top-0 whitespace-nowrap ${className}`}>
        {children}
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={rollKey}
          className={`block whitespace-nowrap ${truncate && !rolling ? "truncate" : ""} ${className}`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
          transition={reduce ? { duration: 0.15 } : spring}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

export function AnnouncementPill({ children, tag: tagProp, href, target, rel, onClick, arrow = true, labels, className = "", ref, ...rest }: AnnouncementPillProps) {
  const reduce = useReduceMotion();
  const words = { ...announcementPillLabels, ...labels };
  const tag = tagProp === undefined ? words.tag : tagProp;

  const interactive = Boolean(href || onClick);
  const base = `group relative inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-panel py-1 pe-3 text-ink ${tag === false ? "ps-3" : "ps-1"} ${
    interactive ? `transition-colors hover:bg-inset dark:hover:bg-float motion-safe:active:scale-[0.98] ${focusRing}` : ""
  } ${className}`;

  const inner = (
    <>
      {/* The tag rolls with the line, so the pill's left part eases to its new width instead of snapping. */}
      {tag !== false && (
        <span className="shrink-0 rounded-full bg-contrast px-2 py-0.5 text-on-contrast">
          <Roll rollKey={keyOf(tag, "tag")} reduce={reduce} className="text-caption font-medium leading-4">
            {tag}
          </Roll>
        </span>
      )}
      <Roll rollKey={keyOf(children, "line")} reduce={reduce} truncate className="text-label font-medium leading-5 tracking-[-0.003em]">
        {children}
      </Roll>
      {arrow && (
        <ArrowRight
          size={16}
          strokeWidth={1.5}
          aria-hidden
          className="shrink-0 text-ink-muted transition-transform duration-200 group-hover:text-ink rtl:-scale-x-100 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5"
        />
      )}
    </>
  );

  const enter = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0.2 } : spring,
  };

  if (href)
    return (
      <motion.a {...rest} {...enter} ref={ref as Ref<HTMLAnchorElement>} href={href} target={target} rel={rel ?? (target === "_blank" ? "noreferrer" : undefined)} onClick={onClick} className={base}>
        {inner}
        {target === "_blank" && <span className="sr-only">{words.newTab}</span>}
      </motion.a>
    );
  if (onClick)
    return (
      <motion.button {...rest} {...enter} ref={ref as Ref<HTMLButtonElement>} type="button" onClick={onClick} className={base}>
        {inner}
      </motion.button>
    );
  return (
    <motion.p {...rest} {...enter} ref={ref as Ref<HTMLParagraphElement>} className={base}>
      {inner}
    </motion.p>
  );
}
