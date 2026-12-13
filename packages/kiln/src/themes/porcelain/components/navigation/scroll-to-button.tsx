/*!
 * Kiln · Porcelain · Scroll-to button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/scroll-to.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Kiln's Button with all its props; native smooth scrolling in place of beUI's Lenis provider, for the
 * page or a scroll box; focus moves to the target, so keyboard and screen reader users carry on from there; the shared
 * reduced-motion hook (it jumps instead of gliding).
 */
"use client";

import type { MouseEvent, RefObject } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { Button, type ButtonProps } from "../actions/button.js";

export type ScrollToButtonTarget = string | number | RefObject<HTMLElement | null>;

export interface ScrollToButtonProps extends ButtonProps {
  /** Where to go: a selector such as "#pricing", an element's ref, or a scroll position in px, e.g. 0 for the top. */
  to: ScrollToButtonTarget;
  /** Room to leave above the target, in px, e.g. 72 to clear a sticky header. */
  offset?: number;
  /** A scrolling box to move instead of the page, e.g. a docs panel's ref. */
  container?: RefObject<HTMLElement | null>;
  /** Move keyboard focus to the target once there (default), so Tab carries on from it. */
  focusTarget?: boolean;
}

function resolve(to: ScrollToButtonTarget, scope: ParentNode): HTMLElement | null {
  if (typeof to === "number") return null;
  if (typeof to === "string") {
    try {
      return scope.querySelector<HTMLElement>(to);
    } catch {
      return null; // Not a valid selector.
    }
  }
  return to.current;
}

/**
 * A button that glides the page, or a scroll box, to a section, such as "See pricing" in a hero or "Back to the
 * summary" at the end of a long page. It moves focus to the section too, and with reduced motion it jumps.
 */
export function ScrollToButton({ to, offset = 0, container, focusTarget = true, onClick, ...rest }: ScrollToButtonProps) {
  const reduce = useReduceMotion();

  const go = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const box = container?.current ?? null;
    const element = resolve(to, box ?? document);
    let top: number;
    if (typeof to === "number") top = to;
    else if (!element) return;
    else if (box) top = element.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - offset;
    else top = element.getBoundingClientRect().top + window.scrollY - offset;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    (box ?? window).scrollTo({ top: Math.max(0, top), behavior });
    if (!focusTarget || !element) return;
    // A section is not focusable by itself: it takes focus from code only, so Tab does not stop on it later.
    if (!element.hasAttribute("tabindex") && element.tabIndex < 0) element.setAttribute("tabindex", "-1");
    element.focus({ preventScroll: true });
  };

  return <Button {...rest} onClick={go} />;
}
