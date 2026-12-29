/*!
 * Kiln · Porcelain · Preview rail
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/preview-rail.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the selection is a `value` pair and stays lit by default; 28 px slots so every tick is a usable
 * target; descriptions reach screen readers through aria-describedby, since the card itself is decorative; the shared
 * tap and press-outside helpers stand in for beUI's gesture hooks; Porcelain card and Kiln's motion tokens.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { usePressOutside, useTapIntent } from "../../../../core/gestures.js";

export interface PreviewRailItem {
  /** Unique key, used as the value, e.g. "pricing". */
  id: string;
  /** The tick's name and the card's title, e.g. "Pricing". */
  label: string;
  /** Muted text under the title in the card, e.g. "Plans for teams of every size". */
  description?: ReactNode;
  /** Makes the tick a link, e.g. "#pricing". On touch, the first tap shows the card and the second follows it. */
  href?: string;
  /** Link target, e.g. "_blank". */
  target?: "_blank" | "_self" | "_parent" | "_top";
  /** Link rel. Default "noreferrer noopener" with a "_blank" target. */
  rel?: string;
}

export interface PreviewRailProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The ticks, in order. */
  items: PreviewRailItem[];
  /** The selected item's id, when you control it, e.g. the section in view. */
  value?: string;
  /** The selected item at first when uncontrolled. Default: the first item. */
  defaultValue?: string;
  /** Called with the id when a tick is picked. */
  onValueChange?: (id: string) => void;
  /** Called with the item when its tick is clicked or tapped, e.g. to scroll to it. */
  onItemSelect?: (item: PreviewRailItem) => void;
  /** Content for the card. Default: the label and description. */
  renderPreview?: (item: PreviewRailItem) => ReactNode;
  /** Shows a card beside the tick under the pointer or focus. Default true. */
  showPreview?: boolean;
  /** Which side of a vertical rail the card sits on. Default "after". */
  previewSide?: "before" | "after";
  /** Keeps the selected tick long while nothing is hovered or focused. Default true. */
  highlightActive?: boolean;
  /** Lays the ticks out in a column or a row. Default "vertical". */
  orientation?: "vertical" | "horizontal";
  /** Length of each tick's slot along the rail, in px. Default 28; keep it at 28 or more so each stays easy to hit. */
  itemSize?: number;
  /** Names the navigation. Default "Section navigation". */
  "aria-label"?: string;
  /** Content beside the rail, e.g. the page the ticks point into. */
  children?: ReactNode;
}

/** Tick lengths by distance from the lit tick: it, its neighbours, theirs, and the rest. */
const REACH = [1, 0.68, 0.44, 0.25] as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

function DefaultPreview({ item }: { item: PreviewRailItem }) {
  const popoverSkin = useSkin("popover", "panel");
  return (
    <div {...popoverSkin?.host} className="rounded-panel bg-float p-4 shadow-floating">
      {popoverSkin?.layer}
      <p className="text-body font-medium text-ink">{item.label}</p>
      {item.description ? <div className="mt-1 text-label leading-5 text-ink-muted">{item.description}</div> : null}
    </div>
  );
}

/**
 * A rail of thin ticks for jumping between sections. The ticks near the pointer stretch out, and a card previews the
 * section under the pointer or focus.
 */
export function PreviewRail({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  onItemSelect,
  renderPreview,
  showPreview = true,
  previewSide = "after",
  highlightActive = true,
  orientation = "vertical",
  itemSize = 28,
  "aria-label": label = "Section navigation",
  children,
  onBlur,
  className = "",
  ref,
  ...rest
}: PreviewRailProps) {
  const reduce = useReduceMotion();
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const [requested, setValue] = useControllableState(valueProp, defaultValue ?? items[0]?.id ?? "", onValueChange);
  // Hover, a tap and keyboard focus each light a tick, and each ends its own way, so they are kept apart: a stray
  // mouse move must not clear a tick the keyboard or a tap chose.
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const tap = useTapIntent();
  const pinnedAtPress = useRef(false);

  // The next press outside stands in for a finger leaving the rail.
  usePressOutside(pinned !== null, root, () => setPinned(null));

  const selected = items.some((item) => item.id === requested) ? requested : (items[0]?.id ?? "");
  const shown = hovered ?? pinned ?? focused ?? "";
  const lit = shown || (highlightActive ? selected : "");
  const litIndex = items.findIndex((item) => item.id === lit);
  const across = orientation === "horizontal";
  const template = items.length ? `repeat(${items.length}, ${itemSize}px)` : undefined;
  const track = across ? { gridTemplateColumns: template } : { gridTemplateRows: template };
  const slot = across ? { width: itemSize } : { height: itemSize };
  const layout = reduce ? { duration: 0 } : springs.glide;

  return (
    <div
      {...rest}
      ref={rootRef}
      onBlur={(event) => {
        onBlur?.(event);
        // Both a tap and the keyboard leave with the focus, so tabbing away never strands the card.
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setFocused(null);
        setPinned(null);
      }}
      className={`relative isolate flex w-full gap-4 ${across ? "min-h-56 flex-col items-center justify-center" : "min-h-72"} ${className}`}
    >
      <nav
        aria-label={label}
        onPointerLeave={(event) => {
          // A finger leaves on lift, which would clear the tick it just chose; the press outside clears that one.
          if (event.pointerType === "mouse") setHovered(null);
        }}
        style={track}
        className={`relative z-10 grid shrink-0 ${across ? "h-12 w-fit max-w-full justify-center self-center" : "w-12 content-center"}`}
      >
        {items.map((item, index) => {
          const current = item.id === selected;
          const isLit = item.id === lit;
          const distance = litIndex < 0 ? Number.POSITIVE_INFINITY : Math.abs(index - litIndex);
          const length = REACH[Math.min(distance, REACH.length - 1)] ?? REACH[REACH.length - 1];
          const describedBy = item.description ? `${uid}-description-${index}` : undefined;

          const handlers = {
            onPointerEnter: (event: ReactPointerEvent<HTMLElement>) => {
              if (event.pointerType === "mouse") setHovered(item.id);
            },
            onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
              tap.start(event);
              pinnedAtPress.current = pinned === item.id;
              setFocused(null);
            },
            // A press the platform takes back sends no click, and a key press has no pointer behind it.
            onPointerCancel: tap.drop,
            onKeyDown: tap.drop,
            onFocus: (event: { currentTarget: HTMLElement }) => {
              if (event.currentTarget.matches(":focus-visible")) setFocused(item.id);
            },
            onClick: (event: MouseEvent<HTMLElement>) => {
              const kind = tap.take();
              if (kind !== null && kind !== "mouse") {
                setPinned(item.id);
                // Otherwise a link would show its card and leave the page in the same tap: the first tap lights the
                // tick, the second follows the link.
                if (item.href && !pinnedAtPress.current) {
                  event.preventDefault();
                  return;
                }
              }
              setValue(item.id);
              onItemSelect?.(item);
            },
          };
          const shared = {
            "aria-label": item.label,
            "aria-describedby": describedBy,
            style: slot,
            className: `relative flex ${across ? "h-12 items-end justify-center" : "w-12 items-center"} rounded-control-xs ${isLit ? "text-ink" : "text-ink-faint"} ${ring}`,
          };
          const tick = (
            <motion.span
              aria-hidden
              initial={false}
              animate={across ? { scaleY: isLit ? 1 : length } : { scaleX: isLit ? 1 : length }}
              transition={layout}
              className={`block rounded-full bg-current ${across ? "h-12 w-0.5 origin-bottom" : "h-0.5 w-12 origin-left"}`}
            />
          );

          return item.href ? (
            <a
              key={item.id}
              {...handlers}
              {...shared}
              href={item.href}
              target={item.target}
              rel={item.rel ?? (item.target === "_blank" ? "noreferrer noopener" : undefined)}
              aria-current={current ? "page" : undefined}
            >
              {tick}
            </a>
          ) : (
            <button key={item.id} type="button" {...handlers} {...shared} aria-current={current ? "location" : undefined}>
              {tick}
            </button>
          );
        })}
      </nav>

      {/* The card repeats what the ticks' names and descriptions already say, so assistive tech skips it. */}
      {showPreview && (
        <div
          aria-hidden
          style={track}
          className={`pointer-events-none absolute z-20 grid ${
            across
              ? "left-1/2 top-1/2 h-5 w-fit max-w-full -translate-x-1/2 -translate-y-1/2 justify-center"
              : previewSide === "before"
                ? "inset-y-0 start-4 end-16 content-center"
                : "inset-y-0 start-16 end-4 content-center"
          }`}
        >
          {items.map((item) => (
            <div key={item.id} style={slot} className={`relative flex items-center ${across ? "justify-center" : ""}`}>
              {item.id === shown && (
                <div className={across ? "absolute bottom-12 left-1/2 w-72 max-w-[80vw] -translate-x-1/2" : `w-full max-w-sm ${previewSide === "before" ? "ms-auto" : ""}`}>
                  <motion.div layoutId={`${uid}-card`} transition={layout}>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={item.id}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, filter: "blur(6px)" }}
                        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -2, filter: "blur(4px)", transition: { duration: 0.12, ease: easings.out } }}
                        transition={{ duration: reduce ? 0 : 0.18, ease: easings.out }}
                      >
                        {renderPreview ? renderPreview(item) : <DefaultPreview item={item} />}
                      </motion.div>
                    </AnimatePresence>
                  </motion.div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {items.map((item, index) =>
        item.description ? (
          <span key={item.id} id={`${uid}-description-${index}`} className="sr-only">
            {item.description}
          </span>
        ) : null,
      )}
      {children ? <div className="min-h-0 min-w-0 flex-1">{children}</div> : null}
    </div>
  );
}
