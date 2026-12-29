/*!
 * Kiln · Porcelain · Billing toggle
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/billing-toggle/billing-toggle.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: built on Segmented control (its pill track, gliding thumb, radio-group keys and hidden input)
 * instead of its own; the savings note rolls to its new text with Action swap's label and takes the accent once
 * picked, or green with tone="success"; uncontrolled use; the price counts with Rolling number and announces the new
 * price.
 */
"use client";

import type { ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel } from "../../../../core/controls.js";
import { SegmentedControl } from "./segmented-control.js";
import { RollingNumber } from "../data-display/rolling-number.js";
import { ActionSwapText } from "../actions/action-swap.js";

export interface BillingToggleOption {
  /** The value reported when this period is picked, e.g. "yearly". */
  value: string;
  /** The period's name, e.g. "Yearly". */
  label: string;
  /** A short savings note after the label, e.g. "Save 20%". */
  badge?: string;
  /** The note once this period is picked, e.g. "2 months free". Defaults to `badge`. */
  activeBadge?: string;
}

export type BillingToggleSize = "md" | "lg";

export interface BillingToggleProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "role"> {
  /** The picked period, when you control it, e.g. "yearly". */
  value?: string;
  /** The period picked at first when uncontrolled. Defaults to the first option. */
  defaultValue?: string;
  /** Called with the new period, e.g. setPeriod. */
  onValueChange?: (value: string) => void;
  /** The periods, in order. Defaults to Monthly and Yearly with "Save 20%". */
  options?: BillingToggleOption[];
  /** 36 px (md) or 40 px (lg) tall. */
  size?: BillingToggleSize;
  /** The savings note's colour once its period is picked: the accent (default) or green. */
  tone?: "accent" | "success";
  /** Stretches across its container, the periods sharing the width. */
  fullWidth?: boolean;
  /** Posts the period with a form through a hidden input, e.g. "billing". */
  name?: string;
  /** Greys it out and ignores input. */
  disabled?: boolean;
  /** Names the group (default "Billing period"). */
  "aria-label"?: string;
}

const DEFAULT_OPTIONS: BillingToggleOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%" },
];

const TONES = { accent: "bg-signal-wash text-signal-ink", success: "bg-positive-wash text-positive-ink" } as const;

/**
 * A billing period switch for pricing pages: a pill track whose thumb glides between Monthly and Yearly, with a
 * savings note that tints and can reword itself ("Save 20%" to "2 months free") once its period is picked. Pair it
 * with BillingTogglePrice, which counts to the new price. A radio group: arrow keys, Home and End move the choice.
 */
export function BillingToggle({
  value,
  defaultValue,
  onValueChange,
  options = DEFAULT_OPTIONS,
  size = "md",
  tone = "accent",
  fullWidth = false,
  name,
  disabled = false,
  "aria-label": ariaLabel = "Billing period",
  className = "",
  ...rest
}: BillingToggleProps) {
  const [current, setCurrent] = useControllableState(value, () => defaultValue ?? options[0]?.value ?? "", onValueChange);

  return (
    <SegmentedControl
      {...rest}
      aria-label={ariaLabel}
      value={current}
      onValueChange={setCurrent}
      size={size === "lg" ? "lg" : "md"}
      shape="pill"
      fullWidth={fullWidth}
      name={name}
      disabled={disabled}
      // Allow a period with a savings note to use the extra space beside the shorter label.
      className={`${fullWidth ? "[&>[role=radio]]:flex-auto" : ""} ${className}`}
      options={options.map((option) => {
        const on = option.value === current;
        const text = on ? (option.activeBadge ?? option.badge) : option.badge;
        const candidates = [option.badge, option.activeBadge].filter((t): t is string => Boolean(t));
        return {
          value: option.value,
          label: option.label,
          accessory: text ? (
            // The space keeps the name "Yearly Save 20%", not "YearlySave 20%"; the pill's flex layout drops it.
            // The note is pulled toward the pill's end, so it reads as part of the segment.
            <>
              {" "}
              <span
                className={`-me-1.5 inline-flex shrink-0 items-center rounded-full font-medium tabular-nums transition-colors duration-200 ${
                  size === "lg" ? "h-6 px-2 text-label leading-5" : "h-5 px-1.5 text-caption leading-4"
                } ${on ? TONES[tone] : "bg-ink/[0.06] text-ink-muted"}`}
              >
                <ActionSwapText text={text} reserve={candidates} effect="roll" align="center" />
              </span>
            </>
          ) : undefined,
        };
      })}
    />
  );
}

export interface BillingTogglePriceProps extends Omit<ComponentProps<"span">, "children"> {
  /** The price for the picked period, e.g. 19 or 190. It counts to a new amount in place. */
  amount: number;
  /** ISO currency code, e.g. "EUR". */
  currency?: string;
  /** BCP 47 locale for the figures, e.g. "de-DE". */
  locale?: string;
  /** Decimal places shown, e.g. 2 for 19.99. */
  decimals?: number;
  /** Words after the price, e.g. "per month". It swaps in place when it changes. */
  period?: string;
  /** The earlier price, struck through beside the amount while it is higher, e.g. 228. */
  was?: number;
  /** Reads the new price out once it lands, in a polite live region. */
  announce?: boolean;
  /** The words it writes itself, to translate them, e.g. `{ price: "Preis", was: "Früher {price}" }`. */
  labels?: Partial<BillingTogglePriceLabels>;
}

/** Every word Billing toggle price writes itself. */
export interface BillingTogglePriceLabels {
  /** Names the price for screen readers without a `period`: "Price". */
  price: string;
  /** Names the price with a `period`: "Price {period}". */
  pricePer: string;
  /** Reads the struck-through earlier price; `{price}` is the amount: "Was {price}". */
  was: string;
}

const DEFAULT_PRICE_LABELS: BillingTogglePriceLabels = {
  price: "Price",
  pricePer: "Price {period}",
  was: "Was {price}",
};

/**
 * A plan price that counts to its new amount when the billing period changes. The struck-through earlier price and
 * the period ease their width, so nothing beside them jumps.
 */
export function BillingTogglePrice({
  amount,
  currency = "USD",
  locale = "en-US",
  decimals = 0,
  period,
  was,
  announce = true,
  labels,
  className = "",
  ...rest
}: BillingTogglePriceProps) {
  const t = { ...DEFAULT_PRICE_LABELS, ...labels };
  const reduce = useReduceMotion();
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const showWas = was !== undefined && was > amount;
  const [wasBefore = "", wasAfter = ""] = t.was.split("{price}");

  return (
    <span {...rest} className={`inline-flex min-w-0 flex-wrap items-end gap-x-2.5 gap-y-1 ${className}`}>
      <RollingNumber value={amount} format={(n) => money.format(n)} size="lg" delta={false} announce={announce} label={period ? fillLabel(t.pricePer, { period }) : t.price} />
      <span className="inline-flex items-baseline whitespace-nowrap pb-1.5 text-body leading-5 text-ink-muted">
        <AnimatePresence initial={false}>
          {showWas && (
            <motion.span
              key="was"
              initial={reduce ? { opacity: 0 } : { opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, width: 0, transition: { ...springs.glide, opacity: { duration: durations.fast } } }}
              transition={reduce ? { duration: durations.fast } : { ...springs.glide, opacity: { duration: durations.base, ease: easings.out } }}
              className="inline-block overflow-x-clip"
            >
              <del className="inline-block pe-1.5 tabular-nums">
                {/* The words around the amount are for screen readers; the amount itself shows. */}
                {wasBefore && <span className="sr-only">{wasBefore}</span>}
                {money.format(was)}
                {wasAfter && <span className="sr-only">{wasAfter}</span>}
              </del>
            </motion.span>
          )}
        </AnimatePresence>
        {/* The period springs its width to each new text, so the struck price beside it never jumps. */}
        {period && <ActionSwapText text={period} effect="roll" />}
      </span>
    </span>
  );
}
