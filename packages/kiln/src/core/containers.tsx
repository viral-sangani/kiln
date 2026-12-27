/*!
 * Kiln · core · container helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/expandable-card/expandable-card.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/card/card.tsx @ 8302b52 (the status line). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: one rolling line for both (changed words rise in one after another, unchanged words hold still),
 * Kiln's motion tokens, an optional polite live region, and inline styles instead of CSS modules, since core is not
 * a Tailwind source.
 */
"use client";

// Shared by Porcelain's containers: Card (its status line), Expandable card (its summary) and Tilt card.

import { useSyncExternalStore, type CSSProperties } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { durations, easings } from "./motion.js";

/** Visually hidden but read by screen readers, as Tailwind's sr-only. */
export const VISUALLY_HIDDEN: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};

/** Words split so that whitespace stays its own part, keyed by position, so a word that changes re-enters. */
export function rollingParts(text: string): string[] {
  return text.split(/(\s+)/).filter((part) => part !== "");
}

const wordMotion: Variants = {
  enter: { opacity: 0, y: "0.35em", filter: "blur(4px)" },
  center: (order: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: durations.base, ease: easings.out, delay: order * 0.04 },
  }),
  exit: { opacity: 0, y: "-0.3em", filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } },
};

export interface RollingTextProps {
  /** The line, e.g. "Updated 2 minutes ago". When it changes, the words that changed rise in and the old ones lift away. */
  text: string;
  /** Reduced motion: words change in place. */
  reduce: boolean;
  /** Announce changes politely (role="status"), for a status that updates while someone reads. */
  live?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * A one-line text whose changed words roll in. The full text is read once from a hidden copy; the animated words are
 * hidden from screen readers. The line never wraps: a long one ends in an ellipsis.
 */
export function RollingText({ text, reduce, live = false, className, style }: RollingTextProps) {
  const parts = rollingParts(text);
  // Entering words stagger in the order they appear; words that stay keep their place and do not move.
  let order = 0;
  return (
    <span role={live ? "status" : undefined} className={className} style={{ position: "relative", display: "block", minWidth: 0, ...style }}>
      <span style={VISUALLY_HIDDEN}>{text}</span>
      <span aria-hidden="true" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {/* Its words are boxes of their own, so the line says which way it reads. */}
        <span dir="auto">
          <AnimatePresence mode="popLayout" initial={false}>
            {parts.map((part, index) => (
              <motion.span
                key={`${index}:${part}`}
                custom={/\s/.test(part) ? 0 : order++}
                variants={wordMotion}
                initial={reduce ? false : "enter"}
                animate="center"
                exit={reduce ? undefined : "exit"}
                style={{ display: "inline-block", whiteSpace: "pre" }}
              >
                {part}
              </motion.span>
            ))}
          </AnimatePresence>
        </span>
      </span>
    </span>
  );
}

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

function subscribeFinePointer(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

/**
 * True on a device with a mouse or trackpad that can hover. Decorative pointer effects (a tilt, a glare) stay off on
 * touch screens, where a tap would leave them stuck. False on the server and during hydration.
 */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    subscribeFinePointer,
    () => (typeof window !== "undefined" && !!window.matchMedia ? window.matchMedia(FINE_POINTER).matches : false),
    () => false,
  );
}
