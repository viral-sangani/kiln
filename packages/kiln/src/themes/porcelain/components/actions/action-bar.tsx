/*!
 * Kiln · Porcelain · Action bar
 * Original Kiln work. A dark pill that states one live fact and carries the one action for it.
 */
"use client";

import { type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { durations, springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export interface ActionBarAction {
  /** The button's words, e.g. "Lock all". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Lock />`. */
  icon?: ReactNode;
  /** Called when it is pressed. */
  onClick?: () => void;
  /** Greys it out and ignores presses. */
  disabled?: boolean;
}

export interface ActionBarProps extends Omit<ComponentProps<"div">, "title" | "children" | "role"> {
  /** The fact, e.g. "4 apps are open". It also names the bar. A new one is read out. */
  title: string;
  /** A quieter line under it, e.g. "They close at midnight". */
  description?: string;
  /** A 20 px glyph or a small visual before the text. */
  icon?: ReactNode;
  /** The one thing to do about it. */
  action?: ActionBarAction;
}

/**
 * A bar for the foot of a screen or a card: what is going on, and the one button that changes it, such as locking,
 * pausing or finishing. It stays dark in both modes, so it reads as the last word on the page. Changed text swaps in
 * place.
 */
export function ActionBar({ title, description, icon, action, className = "", ...rest }: ActionBarProps) {
  const reduce = useReduceMotion();
  return (
    <div role="group" aria-label={title} {...rest} className={`flex min-h-14 w-full items-center gap-3 rounded-panel-lg bg-spotlight p-2 text-on-spotlight ${icon ? "ps-3" : "ps-5"} ${className}`}>
      {icon && (
        <span aria-hidden className="grid size-9 shrink-0 place-items-center [&_svg]:size-5">
          {icon}
        </span>
      )}
      <span className="relative min-w-0 flex-1" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={title}
            className="flex flex-col py-0.5 motion-reduce:transform-none!"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8, transition: { duration: durations.fast } }}
            transition={reduce ? { duration: durations.fast } : springs.glide}
          >
            <span className="text-body font-semibold leading-5">
              {title}
            </span>
            {description && <span className="text-caption leading-4 text-on-spotlight/70">{description}</span>}
          </motion.span>
        </AnimatePresence>
      </span>
      {action && (
        <button
          type="button"
          disabled={action.disabled}
          onClick={action.onClick}
          className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-on-spotlight px-4 text-body font-semibold text-spotlight outline-none transition-[background-color,scale] duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-spotlight active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:active:scale-100 [&_svg]:size-4"
        >
          {action.icon && (
            <span aria-hidden className="flex @max-xs:hidden">
              {action.icon}
            </span>
          )}
          {action.label}
        </button>
      )}
    </div>
  );
}
