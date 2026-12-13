/*!
 * Kiln · core · helpers for the website blocks (site header, site footer, hero, page header, CTA and contact sections)
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/site-header/site-header.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/contact-section/contact-section.tsx and
 * registry/blocks/page-header/page-header.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: the scroll threshold with its hysteresis as a pure function, one hook for the header that turns
 * solid and the page header that condenses, office hours as a pure function with a locale, and one link-or-button for
 * every destination the blocks render.
 */
"use client";

// The shared, theme-free parts of Porcelain's Site header, Site footer, Hero section, Page header, CTA section and
// Contact section. Tested in packages/kiln/test/site-blocks.test.ts. No utility classes here: callers pass their own.

import { useEffect, useState, type ComponentProps, type MouseEvent, type ReactNode, type RefObject } from "react";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Destinations                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface SiteLinkProps extends Omit<ComponentProps<"a">, "onClick" | "children"> {
  /** With an href it renders an anchor; without one, a button that only calls `onClick`. */
  href?: string;
  /** Opens in a new tab, safely. */
  external?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
}

/** An anchor when the destination has an href and a button otherwise, so a demo and a real site share one path. */
export function SiteLink({ href, external, onClick, children, ...rest }: SiteLinkProps) {
  if (href)
    return (
      <a {...rest} href={href} onClick={onClick} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  // What only an anchor understands stays behind; aria-*, data-*, ids and classes carry over.
  const { target: _target, rel: _rel, download: _download, hrefLang: _hrefLang, ping: _ping, referrerPolicy: _referrer, media: _media, type: _type, ...shared } = rest;
  return (
    <button type="button" {...(shared as ComponentProps<"button">)} onClick={onClick}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Scroll                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

/**
 * Whether a scroller counts as scrolled: past `threshold` to turn on, and back to `release` (half the threshold unless
 * given) to turn off, so a header never flickers when the page rests near the edge.
 */
export function scrolledPast(previous: boolean, top: number, threshold: number, release = threshold / 2): boolean {
  return previous ? top > release : top > threshold;
}

/**
 * True once `container` (or the window when it is left out) has scrolled past `threshold` px, with the hysteresis of
 * `scrolledPast`. Reads false on the server and before the first scroll, and while `enabled` is false.
 */
export function useScrolledPast(threshold: number, container?: RefObject<HTMLElement | null>, { enabled = true, release }: { enabled?: boolean; release?: number } = {}): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setScrolled(false);
      return;
    }
    const node = container?.current ?? null;
    const target: HTMLElement | Window = node ?? window;
    const read = () => (node ? node.scrollTop : window.scrollY);
    const update = () => setScrolled((was) => scrolledPast(was, read(), threshold, release));
    update();
    target.addEventListener("scroll", update, { passive: true });
    return () => target.removeEventListener("scroll", update);
  }, [threshold, container, enabled, release]);
  return scrolled;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Offices                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface OfficeState {
  /** The local time, e.g. "9:41 AM". */
  time: string;
  /** Open on a weekday between the opening hours. */
  open: boolean;
}

/** The local time at an office and whether it is open, for `now`, its IANA time zone and its hours (24 h, local). */
export function officeState(timeZone: string, now: Date, hours: readonly [number, number] = [9, 18], locale = "en-US"): OfficeState {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", weekday: "short", hourCycle: "h23" }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = Number(get("hour")) % 24;
  const weekday = get("weekday");
  const [start, end] = hours;
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" }).format(now);
  return { time, open: weekday !== "Sat" && weekday !== "Sun" && hour >= start && hour < end };
}

/** A whole hour as people say it: 9 → "9am", 18 → "6pm", 0 and 24 → "12am", 12 → "12pm". */
export function hourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  return `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
}
