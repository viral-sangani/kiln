/*!
 * Kiln · Porcelain · Hover highlight
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/shared-layout-bg.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: named Hover highlight; token utilities (a tint pill with a control's corners); `orientation` for a
 * row of links as well as a column; `insetX` and `insetY` in place of one inset; an `as` that adds "nav"; `ref` is a
 * prop (React 19, no forwardRef); Kiln's motion tokens and reduced-motion hook (the pill fades between items then).
 */
"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

export type HoverHighlightElement = "div" | "ul" | "nav";
export type HoverHighlightOrientation = "vertical" | "horizontal";

export interface HoverHighlightProps extends Omit<ComponentProps<"div">, "children" | "ref"> {
  /** The items: each child (an <li>, an <a>, a <button>, a row) gets the pill when it is pointed at or holds focus. */
  children: ReactNode;
  /** The element: "ul" for a list of <li> children, "nav" for a row of links. */
  as?: HoverHighlightElement;
  /** How the items are laid out: a column ("vertical", the default) or a row. */
  orientation?: HoverHighlightOrientation;
  /** How far the pill reaches past each item's sides, in px, e.g. 12, so text inside keeps its own alignment. */
  insetX?: number;
  /** How far the pill reaches past each item's top and bottom, in px, e.g. 4. */
  insetY?: number;
  /** Classes for the moving pill, e.g. "bg-signal-wash" for an accent highlight. */
  pillClassName?: string;
  ref?: Ref<HTMLElement>;
}

const variants: Variants = {
  initial: { opacity: 0, filter: "blur(6px)" },
  animate: { opacity: 1, filter: "blur(0px)", transition: { duration: durations.base, ease: easings.out } },
  exit: (active: boolean) => (active ? {} : { opacity: 0, filter: "blur(6px)", transition: { duration: durations.base, ease: easings.out } }),
};
const reducedVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: durations.instant } },
  exit: (active: boolean) => (active ? {} : { opacity: 0, transition: { duration: 0 } }),
};

type ItemProps = { className?: string; onMouseEnter?: (event: MouseEvent<HTMLElement>) => void; onFocus?: (event: FocusEvent<HTMLElement>) => void; children?: ReactNode };

/**
 * A list or a row whose items share one soft pill that glides to whichever item is pointed at or focused, as in a
 * site's nav or a settings menu. The pill stays on a focused item when the pointer leaves, so the keyboard position
 * stays visible.
 */
export function HoverHighlight({ children, as = "div", orientation = "vertical", insetX = 12, insetY = 0, pillClassName = "", className = "", onMouseLeave, onBlur, ref, ...rest }: HoverHighlightProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const uid = useId();
  const reduce = useReduceMotion();
  // Focus leaving the list clears the pill only when the pointer is not still resting on an item.
  const hovering = useRef(false);

  const items = Children.toArray(children)
    .filter(isValidElement)
    .map((child, index) => {
      const el = child as ReactElement<ItemProps>;
      const key = el.key ? String(el.key) : `item-${index}`;
      return cloneElement(
        el,
        {
          key,
          // isolate: the pill sits behind the item's own content but in front of whatever is behind the list.
          className: `relative isolate ${el.props.className ?? ""}`,
          onMouseEnter: (event: MouseEvent<HTMLElement>) => {
            el.props.onMouseEnter?.(event);
            hovering.current = true;
            setActiveId(key);
          },
          // Focus bubbles in React, so a link or button anywhere inside the item brings the pill to it too.
          onFocus: (event: FocusEvent<HTMLElement>) => {
            el.props.onFocus?.(event);
            setActiveId(key);
          },
        },
        <>
          <AnimatePresence custom={activeId !== null}>
            {activeId !== null && (
              <motion.span
                aria-hidden
                variants={reduce ? reducedVariants : variants}
                initial="initial"
                animate="animate"
                exit="exit"
                custom={activeId !== null}
                className="pointer-events-none absolute -z-10"
                style={{ left: -insetX, right: -insetX, top: -insetY, bottom: -insetY }}
              >
                {activeId === key && (
                  <motion.span
                    layoutId={`hover-highlight-${uid}`}
                    transition={reduce ? { duration: 0 } : springs.glide}
                    className={`pointer-events-none block size-full rounded-control bg-tint ${pillClassName}`}
                  />
                )}
              </motion.span>
            )}
          </AnimatePresence>
          {el.props.children}
        </>,
      );
    });

  const mouseLeave = (event: MouseEvent<HTMLDivElement>) => {
    hovering.current = false;
    // The pill stays on a focused item, so the keyboard position stays visible.
    if (!event.currentTarget.contains(document.activeElement)) setActiveId(null);
    onMouseLeave?.(event);
  };
  const blur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (!hovering.current && !(next instanceof Node && event.currentTarget.contains(next))) setActiveId(null);
    onBlur?.(event);
  };

  // layoutRoot scopes the pill's layout animation to this list, so a fixed or scrolled ancestor can't smear its movement.
  const Root = motion[as] as typeof motion.div;
  return (
    <Root
      {...(rest as object)}
      ref={ref as Ref<HTMLDivElement>}
      layoutRoot
      onMouseLeave={mouseLeave}
      onBlur={blur}
      data-slot="hover-highlight"
      className={`m-0 flex list-none p-0 ${orientation === "vertical" ? "w-full flex-col" : "flex-row flex-wrap items-center"} ${className}`}
    >
      {items}
    </Root>
  );
}
