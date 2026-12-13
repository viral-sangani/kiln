/*!
 * Kiln · Porcelain · Bounce nav
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/bounce-sidebar.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: renamed Bounce nav, since it is a list for any column rather than a whole sidebar; the shared
 * state helper for the value pair; Porcelain rows with the signal dot; reduced motion moves the dot without a hop.
 */
"use client";

import { useCallback, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { arc, useAnimate } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";

export interface BounceNavItem {
  /** Unique key, used as the value, e.g. "inbox". */
  id: string;
  /** The row's text, e.g. "Inbox". */
  label: ReactNode;
  /** Renders a link to this address instead of a button, e.g. "/inbox". */
  href?: string;
  /** A 16 px glyph before the label, e.g. `<Inbox />`. */
  icon?: ReactNode;
  /** Dims the row and stops it being picked. */
  disabled?: boolean;
  /** Where the link opens, e.g. "_blank". Only with `href`. */
  target?: "_blank" | "_self" | "_parent" | "_top";
  /** Link rel. Default "noreferrer noopener" with a "_blank" target. */
  rel?: string;
}

export interface BounceNavProps extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  /** The rows, in order. */
  items: BounceNavItem[];
  /** The current row's id, when you control it, e.g. from the router. */
  value?: string;
  /** The current row at first when uncontrolled. Default: the first item. */
  defaultValue?: string;
  /** Called with the id when a row is picked. */
  onValueChange?: (id: string) => void;
  /** Names the navigation. Default "Sidebar navigation". */
  "aria-label"?: string;
}

const DOT = 6;
// A quick, lightly underdamped landing; the sideways arc carries the bounce.
const BOUNCE = { type: "spring", stiffness: 280, damping: 18, mass: 0.3 } as const;
// arc() bends with the distance travelled, so it is capped: a neighbour gets a small hop and a long jump peaks near
// 20 px instead of swinging out of the column.
const ARC_MAX_STRENGTH = 0.26;
const ARC_MAX_BULGE = 40;

/** A column of links or buttons with a small dot that hops along an arc to the current one. */
export function BounceNav({ items, value: valueProp, defaultValue, onValueChange, "aria-label": label = "Sidebar navigation", className = "", ...rest }: BounceNavProps) {
  const reduce = useReduceMotion();
  const [requested, setValue] = useControllableState(valueProp, defaultValue ?? items[0]?.id ?? "", onValueChange);
  const selected = items.some((item) => item.id === requested) ? requested : (items[0]?.id ?? "");
  const selectedIndex = items.findIndex((item) => item.id === selected);
  const list = useRef<HTMLUListElement>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const latest = useRef(selected);
  const previous = useRef(selectedIndex);
  const placed = useRef(false);
  const dotY = useRef(0);
  const [dot, animate] = useAnimate<HTMLSpanElement>();
  latest.current = selected;

  const centreOf = (row: HTMLLIElement) => row.offsetTop + (row.offsetHeight - DOT) / 2;

  const place = useCallback(
    (y: number) => {
      if (!dot.current) return;
      animate(dot.current, { x: 0, y }, { duration: 0 });
      dotY.current = y;
      placed.current = true;
    },
    [animate, dot],
  );

  // A resize moves rows, and the dot follows without a hop.
  const snap = useCallback(() => {
    const row = rows.current.get(latest.current);
    if (row) place(centreOf(row));
  }, [place]);

  useLayoutEffect(() => {
    const row = rows.current.get(selected);
    if (!row) return;
    const y = centreOf(row);
    const moved = placed.current && previous.current !== selectedIndex;
    previous.current = selectedIndex;
    if (!moved || reduce || !dot.current) return place(y);
    const distance = y - dotY.current;
    const travel = Math.abs(distance);
    const long = Math.min(1, Math.max(0, (travel - 48) / 120));
    dotY.current = y;
    animate(
      dot.current,
      { x: 0, y },
      {
        ...BOUNCE,
        stiffness: BOUNCE.stiffness - 60 * long,
        damping: BOUNCE.damping + long,
        mass: BOUNCE.mass + 0.15 * long,
        // Measured against the direction of travel, so both ways bulge to the start side, away from the labels.
        path: arc({ strength: Math.min(ARC_MAX_STRENGTH, ARC_MAX_BULGE / Math.max(travel, 1)), direction: distance > 0 ? "ccw" : "cw" }),
      },
    );
  }, [selected, selectedIndex, reduce, animate, dot, place]);

  useLayoutEffect(() => {
    const el = list.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(snap);
    observer.observe(el);
    return () => observer.disconnect();
  }, [snap]);

  return (
    <nav {...rest} aria-label={label} className={`relative ${className}`}>
      <ul ref={list} className="relative flex list-none flex-col gap-1 ps-6">
        {selectedIndex >= 0 && (
          <li aria-hidden role="presentation" className="pointer-events-none absolute inset-0">
            <span ref={dot} style={{ width: DOT, height: DOT }} className="absolute start-3 top-0 rounded-full bg-signal" />
          </li>
        )}
        {items.map((item) => {
          const current = item.id === selected;
          const content = (
            <>
              {item.icon ? (
                <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
                  {item.icon}
                </span>
              ) : null}
              <span className="min-w-0 truncate">{item.label}</span>
            </>
          );
          const look = `flex min-h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-start text-body font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
            current ? "text-ink" : "text-ink-muted"
          } ${item.disabled ? "cursor-not-allowed opacity-50" : "hover:bg-tint hover:text-ink"}`;
          return (
            <li
              key={item.id}
              ref={(node) => {
                if (node) rows.current.set(item.id, node);
                else rows.current.delete(item.id);
              }}
              className="relative"
            >
              {item.href ? (
                <a
                  href={item.disabled ? undefined : item.href}
                  target={item.target}
                  rel={item.rel ?? (item.target === "_blank" ? "noreferrer noopener" : undefined)}
                  aria-current={current ? "page" : undefined}
                  aria-disabled={item.disabled || undefined}
                  role={item.disabled ? "link" : undefined}
                  tabIndex={item.disabled ? -1 : undefined}
                  onClick={(event) => {
                    if (item.disabled) return event.preventDefault();
                    setValue(item.id);
                  }}
                  className={look}
                >
                  {content}
                </a>
              ) : (
                <button type="button" disabled={item.disabled} aria-current={current ? "page" : undefined} onClick={() => setValue(item.id)} className={look}>
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
