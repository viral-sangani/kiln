/*!
 * Kiln · Porcelain · Expandable card
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/expandable-card/expandable-card.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities instead of CSS modules; an `expanded` / `defaultExpanded` / `onExpandedChange`
 * pair; the header button sits in a heading (`headingLevel`); an optional leading icon; the rolling summary comes from
 * src/core/containers.tsx; Kiln's motion tokens and reduced-motion hook (size changes at once then).
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { animate, motion, useMotionValue, type Transition } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { RollingText } from "../../../../core/containers.js";

type NativeArticle = Omit<
  ComponentProps<"article">,
  "title" | "children" | "ref" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd" | "onDragOver" | "onDragLeave" | "onDragEnter" | "onDragExit" | "onDrop"
>;

export interface ExpandableCardProps extends NativeArticle {
  /** The header's name, e.g. "Shipping to Berlin". */
  title: string;
  /** A one-line summary under the title, e.g. "3 parcels · arrives Thursday". When it changes, the changed words roll in. */
  description?: string;
  /** A glyph before the title, e.g. `<Package />` from lucide-react. */
  icon?: ReactNode;
  /** What the card reveals when it opens. It is laid out at the open width the whole time, so it never reflows while the card moves. */
  children: ReactNode;
  /** Whether the card is open, for controlled use. */
  expanded?: boolean;
  /** Whether the card starts open, uncontrolled. */
  defaultExpanded?: boolean;
  /** Called with the new state when the header is pressed, or with false when Escape closes it. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Closed width cap in px, e.g. 320. The card is centred and never wider than its container. Fills the container when left out. */
  width?: number;
  /** Open width cap in px, e.g. 480, so the card can grow sideways into more room. Defaults to `width`. */
  expandedWidth?: number;
  /** The heading level that wraps the header button, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  ref?: Ref<HTMLElement>;
}

/**
 * One spring carries the box in width and height together, so the close is the exact mirror of the open. Size is
 * animated for real, not with a scale, so text, borders and corners never stretch.
 */
const morph = springs.glide;
/** On close the details fade first, then the box starts to shrink; on open they fade in once the box has made room. */
const CLOSE_HOLD = 0.06;
/** A close that reverses an open still in flight skips the hold, so the spring turns around with its speed. */
const SETTLE_MS = 450;
const still: Transition = { duration: 0 };
const boxTransition = (expanded: boolean, hold: boolean): Transition => (expanded || !hold ? morph : { ...morph, delay: CLOSE_HOLD });
const contentTransition = (expanded: boolean): Transition =>
  expanded ? { duration: durations.base, ease: easings.out, delay: 0.12 } : { duration: durations.instant, ease: easings.out };

export function ExpandableCard({
  title,
  description,
  icon,
  children,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  width,
  expandedWidth,
  headingLevel = 3,
  className = "",
  style,
  onKeyDown,
  ref,
  ...rest
}: ExpandableCardProps) {
  const cardSkin = useSkin("card", "raised");
  const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
  const [hold, setHold] = useState(true);
  const lastToggle = useRef(0);
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as const;
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  // The room the card may use, measured from its centring track. Until it is known, CSS caps the width.
  const trackRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<number | null>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setRoom(track.clientWidth || null);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  const openCap = expandedWidth ?? width;
  const fit = (cap: number | undefined) => (room === null ? undefined : Math.min(room, cap ?? room));
  const boxWidth = fit(expanded ? openCap : width);
  // The details keep their open width the whole time, so nothing inside reflows while the box changes size.
  const innerWidth = fit(openCap);

  // The width lives in a motion value: the first measurement lands at once, later ones spring from where it is.
  const boxWidthValue = useMotionValue<number | string>("100%");
  const placed = useRef(false);
  const widthTransition = reduce ? still : boxTransition(expanded, hold);
  useLayoutEffect(() => {
    if (boxWidth === undefined) return;
    if (!placed.current) {
      placed.current = true;
      boxWidthValue.jump(boxWidth);
      return;
    }
    const controls = animate(boxWidthValue, boxWidth, widthTransition);
    return () => controls.stop();
  }, [boxWidth, boxWidthValue]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (next: boolean) => {
    const now = performance.now();
    setHold(now - lastToggle.current > SETTLE_MS);
    lastToggle.current = now;
    setExpanded(next);
  };

  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Escape" || !expanded) return;
    // Escape closes the card and is used up, so a dialog around it stays open.
    event.preventDefault();
    toggle(false);
    triggerRef.current?.focus();
  };

  // Caps for the first paint, before the room is measured.
  const caps = { maxWidth: room === null ? ((expanded ? openCap : width) ?? "100%") : "100%" } as CSSProperties;

  return (
    <div ref={trackRef} className="flex w-full min-w-0 justify-center">
      <motion.article
        {...cardSkin?.host}
        {...rest}
        ref={ref as Ref<HTMLElement>}
        data-expanded={expanded || undefined}
        style={{ ...style, ...caps, width: boxWidthValue }}
        onKeyDown={keyDown}
        className={`group/expandable w-full overflow-hidden rounded-panel bg-panel text-ink shadow-resting ${className}`}
      >
        {cardSkin?.layer}
        <Heading className="m-0">
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => toggle(!expanded)}
            className="flex min-h-16 w-full items-center gap-3 px-5 py-3.5 text-left outline-none transition-colors hover:bg-ink/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal active:bg-ink/[0.05]"
          >
            {icon && (
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-control bg-inset text-ink-muted [&_svg]:size-[18px]">
                {icon}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-medium leading-5 text-ink">{title}</span>
              {description && <RollingText text={description} reduce={reduce} className="mt-0.5 text-caption leading-4 text-ink-muted tabular-nums" />}
            </span>
            <motion.span
              aria-hidden
              initial={false}
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={reduce ? still : boxTransition(expanded, hold)}
              className="grid shrink-0 place-items-center text-ink-muted transition-colors group-hover/expandable:text-ink group-data-[expanded]/expandable:text-ink"
            >
              <ChevronDown size={18} strokeWidth={1.75} />
            </motion.span>
          </button>
        </Heading>
        {/* The panel stays mounted so a second press mid-animation turns around from where it is; inert keeps closed details out of reach. */}
        <motion.div
          id={panelId}
          inert={!expanded}
          initial={false}
          animate={{ height: expanded ? "auto" : 0 }}
          transition={reduce ? still : boxTransition(expanded, hold)}
          // An inset line, not a border, so a closed panel is truly zero high and nothing pops at the end of the close.
          className="overflow-hidden bg-inset text-body leading-6 text-ink-muted shadow-[inset_0_1px_0_var(--kiln-line)]"
        >
          <motion.div
            style={innerWidth === undefined ? undefined : { width: innerWidth }}
            initial={false}
            animate={{ opacity: expanded ? 1 : 0 }}
            transition={reduce ? still : contentTransition(expanded)}
            className="px-5 pb-5 pt-4"
          >
            {children}
          </motion.div>
        </motion.div>
      </motion.article>
    </div>
  );
}
