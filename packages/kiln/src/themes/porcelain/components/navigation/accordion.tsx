/*!
 * Kiln · Porcelain · Accordion
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/navigation/accordion.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/bouncy-accordion.tsx @ 76c1804 (the split variant). Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: a "split" variant: rows joined in one card, where an open item springs out into a card of its own.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type AccordionVariant = "plain" | "contained" | "separated" | "split";

export interface AccordionItem {
  value: string;
  title: string;
  content: ReactNode;
  /** A glyph before the title. */
  icon?: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  /** Plain divider rows, rows inside one card, one card per item, or "split": rows joined in one card, where an open
   *  item springs out into a card of its own. */
  variant?: AccordionVariant;
  size?: "sm" | "md";
  /** "single" keeps one item open at a time; "multiple" lets several stay open. */
  type?: "single" | "multiple";
  /** The open items, by value. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Heading level that wraps each header button, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

const spring = springs.glide;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const card = "bg-panel shadow-resting dark:shadow-hairline";

const ROOT: Record<AccordionVariant, string> = {
  plain: "flex flex-col",
  contained: `flex flex-col gap-0.5 rounded-menu p-1 ${card}`,
  separated: "flex flex-col",
  split: "flex flex-col",
};

const SIZE = {
  md: {
    text: "text-body leading-5",
    trigger: { plain: "min-h-12 gap-3 px-3 py-3", contained: "min-h-12 gap-3 px-3 py-3", separated: "min-h-12 gap-3 px-4 py-3", split: "min-h-12 gap-3 px-4 py-3" },
    body: { plain: "px-3 pb-3", contained: "px-3 pb-4", separated: "px-4 pb-4", split: "px-4 pb-4" },
    radius: "rounded-control",
    // separated cards sit 12 px apart so their shadows don't meet
    stack: "gap-3",
    // split: how far an open item stands apart from the rows around it, in px
    split: 12,
  },
  sm: {
    text: "text-label leading-5",
    trigger: { plain: "min-h-10 gap-2.5 px-2.5 py-2.5", contained: "min-h-10 gap-2.5 px-2.5 py-2.5", separated: "min-h-10 gap-2.5 px-3.5 py-2.5", split: "min-h-10 gap-2.5 px-3.5 py-2.5" },
    body: { plain: "px-2.5 pb-2.5", contained: "px-2.5 pb-3", separated: "px-3.5 pb-3", split: "px-3.5 pb-3" },
    radius: "rounded-control-sm",
    stack: "gap-2",
    split: 8,
  },
};

export function Accordion({ items, variant = "plain", size = "md", type = "single", value, defaultValue = [], onValueChange, headingLevel = 3, className = "" }: AccordionProps) {
  const cardSkin = useSkin("card", variant === "separated" ? "raised" : "plain");
  const id = useId();
  const Heading = `h${headingLevel}` as const;
  const reduce = useReduceMotion();
  const [inner, setInner] = useState<string[]>(defaultValue);
  const openValues = value ?? inner;
  const s = SIZE[size];

  const toggle = (v: string) => {
    const isOpen = openValues.includes(v);
    const next = type === "single" ? (isOpen ? [] : [v]) : isOpen ? openValues.filter((x) => x !== v) : [...openValues, v];
    setInner(next);
    onValueChange?.(next);
  };

  // Up / Down / Home / End move between the headers (Enter and Space toggle natively).
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const target = e.target as HTMLElement;
    if (target.dataset.accordion !== id) return;
    const triggers = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-accordion]:not(:disabled)")).filter((b) => b.dataset.accordion === id);
    const at = triggers.indexOf(target as HTMLButtonElement);
    e.preventDefault();
    const to = e.key === "Home" ? 0 : e.key === "End" ? triggers.length - 1 : (at + (e.key === "ArrowDown" ? 1 : -1) + triggers.length) % triggers.length;
    triggers[to]?.focus();
  };

  return (
    <div onKeyDown={onKeyDown} className={`w-full ${ROOT[variant]} ${variant === "separated" ? s.stack : ""} ${className}`}>
      {items.map((item, index) => {
        const open = openValues.includes(item.value);
        // split: an open item, and the rows either side of it, round their corners and stand apart.
        const prevOpen = index > 0 && openValues.includes(items[index - 1]!.value);
        const nextOpen = index < items.length - 1 && openValues.includes(items[index + 1]!.value);
        const startsGroup = open || index === 0 || prevOpen;
        const endsGroup = open || index === items.length - 1 || nextOpen;
        const apart = index > 0 && (open || prevOpen);
        const triggerId = `${id}-trigger-${item.value}`;
        const panelId = `${id}-panel-${item.value}`;
        const shape =
          variant === "separated"
            ? open
              ? "rounded-t-menu"
              : "rounded-menu"
            : variant === "split"
              ? `${startsGroup ? "rounded-t-menu" : ""} ${endsGroup && !open ? "rounded-b-menu" : ""}`
              : s.radius;
        const wrapper =
          variant === "plain"
            ? "border-b border-line py-1"
            : variant === "contained"
              ? `${s.radius} transition-colors ${open ? "bg-tint" : ""}`
              : variant === "split"
                ? `${card} transition-[border-radius] duration-300 ease-glide ${startsGroup ? "rounded-t-menu" : ""} ${endsGroup ? "rounded-b-menu" : ""}`
                : `rounded-menu ${card}`;

        return (
          <motion.div
            {...cardSkin?.host}
            key={item.value}
            className={wrapper}
            initial={false}
            animate={variant === "split" ? { marginTop: apart ? s.split : 0 } : undefined}
            transition={reduce ? { duration: 0 } : spring}
          >
            {cardSkin?.layer}
            <Heading>
              <button
                type="button"
                id={triggerId}
                data-accordion={id}
                aria-expanded={open}
                // The panel is only mounted while open.
                aria-controls={open ? panelId : undefined}
                disabled={item.disabled}
                onClick={() => toggle(item.value)}
                className={`flex w-full items-center text-start ${s.trigger[variant]} ${shape} transition-colors enabled:hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
              >
                {item.icon && <span className="flex shrink-0 text-ink-muted">{item.icon}</span>}
                <span className={`min-w-0 flex-1 font-medium text-ink ${s.text}`}>{item.title}</span>
                <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : variant === "split" ? springs.wobble : spring} className="flex shrink-0 text-ink-muted">
                  <ChevronDown size={size === "md" ? 20 : 16} strokeWidth={1.5} />
                </motion.span>
              </button>
            </Heading>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  key="panel"
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  // split opens on a springy bounce; every variant closes without one, so the height never dips below 0.
                  exit={{ height: 0, opacity: 0, transition: reduce ? { duration: 0 } : { height: spring, opacity: { duration: 0.2 } } }}
                  transition={reduce ? { duration: 0 } : { height: variant === "split" ? springs.wobble : spring, opacity: { duration: 0.2 } }}
                  className="overflow-hidden"
                >
                  <div className={`${s.body[variant]} ${s.text} text-pretty text-ink-muted`}>{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
