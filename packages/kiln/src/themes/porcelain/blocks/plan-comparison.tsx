/*!
 * Kiln · Porcelain · Plan comparison
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/plan-comparison/plan-comparison.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; any number of plans, features and billing periods as
 * props instead of two fixed plans; "differences only" works the shared rows out itself; Kiln's Button, Switch,
 * Segmented control and Rolling number; billing, selection and the filter work controlled or uncontrolled; one
 * announcement for a new price instead of one per plan; the heading level is the caller's; the shared reduced-motion
 * hook, exits included.
 */
"use client";

import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Check } from "lucide-react";
import { Button } from "../components/actions/button.js";
import { Switch } from "../components/choice/switch.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { RollingNumber } from "../components/data-display/rolling-number.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { contentRowDiffers } from "../../../core/content-blocks.js";
import type { HeadingLevel } from "./parts.js";
import { fillLabel } from "../../../core/controls.js";

/** true reads "Included" with a check, false "Not included", and text prints as written, e.g. "3 workspaces". */
export type PlanComparisonValue = boolean | string;

/** One plan. */
export interface PlanComparisonPlan {
  /** Stable id the features' `values` use, e.g. "team". */
  id: string;
  /** e.g. "Team". */
  name: string;
  /** Who it is for, e.g. "For a studio with clients". */
  description?: string;
  /** The price per billing period id, e.g. `{ monthly: 13, yearly: 10 }`. */
  prices: Record<string, number>;
}

/** One row of the matrix. */
export interface PlanComparisonFeature {
  /** Stable id (default the label). */
  id?: string;
  /** e.g. "Audit log". */
  label: string;
  /** A value per plan id: `{ team: "30 days", studio: "Unlimited" }`. A missing value reads "Not included". */
  values: Record<string, PlanComparisonValue>;
}

/** A billing period people can switch to. */
export interface PlanComparisonBilling {
  /** The id the plans' `prices` use, e.g. "yearly". */
  value: string;
  /** e.g. "Yearly". */
  label: string;
  /** A line under the switch while it is chosen, e.g. "Two months free when you pay for a year". */
  note?: string;
}

/** Every word the comparison writes itself, for translation. */
export interface PlanComparisonLabels {
  /** A true value, beside a check: "Included". */
  included: string;
  /** A false or missing value: "Not included". */
  notIncluded: string;
  /** Names the billing switch: "Billing period". */
  billingPeriod: string;
  /** The count in the filter bar: "{shown} of {total} features". */
  featureCount: string;
  /** The switch that folds shared rows: "Show differences only". */
  differencesOnly: string;
  /** Names the matrix: "Team, Studio: plan comparison". */
  table: (plans: string[]) => string;
  /** A chosen plan's button: "Selected". */
  selected: string;
  /** Another plan's button: "Select {plan}". */
  select: string;
  /** Announced when a plan is chosen: "{plan} selected". */
  planSelected: string;
  /** Announced when it is chosen again: "{plan} no longer selected". */
  planDeselected: string;
  /** Announced when billing changes: "Yearly billing: Team $10, Studio $20 per seat / month". */
  billingChanged: (period: string, prices: { plan: string; price: string }[], unit: string) => string;
}

const DEFAULT_LABELS: PlanComparisonLabels = {
  included: "Included",
  notIncluded: "Not included",
  billingPeriod: "Billing period",
  featureCount: "{shown} of {total} features",
  differencesOnly: "Show differences only",
  table: (plans) => `${plans.join(", ")}: plan comparison`,
  selected: "Selected",
  select: "Select {plan}",
  planSelected: "{plan} selected",
  planDeselected: "{plan} no longer selected",
  billingChanged: (period, prices, unit) => `${period} billing: ${prices.map((p) => `${p.plan} ${p.price}`).join(", ")} ${unit}`,
};

export interface PlanComparisonProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The plans, in order: two or three read best. */
  plans: PlanComparisonPlan[];
  /** The rows. Rows where every plan holds the same value fold away with "Show differences only". */
  features: PlanComparisonFeature[];
  /** The billing periods (default Monthly and Yearly). One period hides the switch. */
  billingOptions?: PlanComparisonBilling[];
  /** The billing period shown, when you control it, e.g. "yearly". */
  billing?: string;
  /** The billing period shown at first when uncontrolled (default the first). */
  defaultBilling?: string;
  /** Called with the period a person picks. */
  onBillingChange?: (billing: string) => void;
  /** The chosen plan's id, or null, when you control it. */
  selected?: string | null;
  /** The plan chosen at first when uncontrolled (default none). */
  defaultSelected?: string | null;
  /** Called when a plan is chosen, or with null when it is chosen again to clear it. */
  onSelectedChange?: (plan: string | null) => void;
  /** Shows only the rows that differ between plans, when you control it. */
  differencesOnly?: boolean;
  /** Starts with only the differences shown, when uncontrolled (default false). */
  defaultDifferencesOnly?: boolean;
  /** Called when the switch is flipped. */
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** Formats a price, e.g. `(n) => "€" + n`. Default US dollars without cents, in `locale`. */
  formatPrice?: (amount: number) => string;
  /** BCP 47 locale for the default prices, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** The line beside each price (default "per seat / month"). */
  priceUnit?: string;
  /** The heading of the matrix's first column (default "What changes"). */
  featureHeading?: string;
  /** A small note at the bottom, e.g. "Prices in USD. Yearly plans are billed annually." */
  footnote?: ReactNode;
  /** The heading (default "Compare plans"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Every plan includes unlimited projects." */
  description?: ReactNode;
  /** One action in the filter bar, e.g. a "Contact us" link button. */
  action?: ReactNode;
  /** Level of the heading (default 2); the plan names are one level below. */
  headingLevel?: HeadingLevel;
  /** Replaces the words the comparison writes itself, e.g. `{ included: "Enthalten" }`. */
  labels?: Partial<PlanComparisonLabels>;
  className?: string;
}

const DEFAULT_BILLING: PlanComparisonBilling[] = [
  { value: "monthly", label: "Monthly", note: "Billed month to month" },
  { value: "yearly", label: "Yearly", note: "Billed yearly" },
];
const usd = (n: number, locale: string) =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
const featureKey = (f: PlanComparisonFeature) => f.id ?? f.label;

function Value({ value, t }: { value: PlanComparisonValue | undefined; t: PlanComparisonLabels }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1.5 text-ink">
        <Check aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-positive" />
        {t.included}
      </span>
    );
  }
  if (value === false || value === undefined) return <span className="text-ink-muted">{t.notIncluded}</span>;
  return <span>{value}</span>;
}

/**
 * The plans side by side for a pricing page: each plan's name, who it is for, its price for the chosen billing period
 * (it counts to the new figure when the period changes) and a Select button; under them, a matrix of what each plan
 * includes. "Show differences only" folds away the rows every plan shares. On a narrow card each feature's name sits
 * above its values. Unlike Comparison table, which sets your product against competitors, this compares your own
 * plans, with prices and a choice.
 */
export function PlanComparison({
  plans,
  features,
  billingOptions = DEFAULT_BILLING,
  billing: billingProp,
  defaultBilling,
  onBillingChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  differencesOnly: differencesProp,
  defaultDifferencesOnly = false,
  onDifferencesOnlyChange,
  formatPrice: formatPriceProp,
  locale = "en-US",
  priceUnit = "per seat / month",
  featureHeading = "What changes",
  footnote,
  title = "Compare plans",
  description,
  action,
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: PlanComparisonProps) {
  const id = useId();
  const t = { ...DEFAULT_LABELS, ...labels };
  const formatPrice = formatPriceProp ?? ((n: number) => usd(n, locale));
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as "h2";
  const PlanHeading = `h${Math.min(6, headingLevel + 1)}` as "h3";
  const [chosenBilling, setBilling] = useControllableState(billingProp, () => defaultBilling ?? billingOptions[0]?.value ?? "", onBillingChange);
  const billing = billingOptions.some((b) => b.value === chosenBilling) ? chosenBilling : (billingOptions[0]?.value ?? chosenBilling);
  const period = billingOptions.find((b) => b.value === billing);
  const [selected, setSelected] = useControllableState<string | null>(selectedProp, defaultSelected, onSelectedChange);
  const [differencesOnly, setDifferencesOnly] = useControllableState(differencesProp, defaultDifferencesOnly, onDifferencesOnlyChange);
  // What the status line says: the new prices once billing changes, or the chosen plan. Empty until someone acts.
  const [status, setStatus] = useState("");

  const ids = plans.map((p) => p.id);
  const shown = differencesOnly ? features.filter((f) => contentRowDiffers(f.values, ids)) : features;
  const price = (plan: PlanComparisonPlan) => plan.prices[billing] ?? 0;
  const grid = { "--plans": plans.length } as CSSProperties;
  // Wide: the feature column and one per plan. Narrow: the feature's name spans the row, its values sit under the plans.
  const cols = "grid grid-cols-[minmax(0,1.1fr)_repeat(var(--plans),minmax(0,1fr))] @max-[34rem]:grid-cols-[repeat(var(--plans),minmax(0,1fr))]";
  const edge = "border-s border-line @max-[34rem]:[&:nth-child(2)]:border-s-0";

  const chooseBilling = (next: string) => {
    setBilling(next);
    const label = billingOptions.find((b) => b.value === next)?.label ?? next;
    setStatus(t.billingChanged(label, plans.map((p) => ({ plan: p.name, price: formatPrice(p.prices[next] ?? 0) })), priceUnit));
  };
  const choosePlan = (plan: PlanComparisonPlan) => {
    const next = selected === plan.id ? null : plan.id;
    setSelected(next);
    setStatus(fillLabel(next ? t.planSelected : t.planDeselected, { plan: plan.name }));
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`@container w-full min-w-0 overflow-hidden rounded-panel bg-panel kiln-glass-panel text-body leading-5 text-ink shadow-resting dark:shadow-hairline ${className}`}
      style={grid}
      {...rest}
    >
      <div className="flex flex-col gap-x-8 gap-y-4 px-5 pb-5 pt-6 @[45rem]:flex-row @[45rem]:items-end @[45rem]:justify-between @[45rem]:px-8 @[45rem]:pb-6 @[45rem]:pt-8">
        <div className="min-w-0 max-w-[35rem]">
          <Heading id={`${id}-title`} className="text-balance text-heading font-medium leading-8 tracking-[-0.02em] text-ink @[34rem]:text-display-sm @[34rem]:leading-9">
            {title}
          </Heading>
          {description && <p className="mt-2 max-w-[46ch] text-pretty text-body leading-5 text-ink-muted">{description}</p>}
        </div>
        {billingOptions.length > 1 && (
          <div className="grid shrink-0 justify-items-start gap-1.5 @[45rem]:justify-items-end">
            <SegmentedControl aria-label={t.billingPeriod} options={billingOptions.map(({ value, label }) => ({ value, label }))} value={billing} onValueChange={chooseBilling} />
            <p className="min-h-4 text-caption leading-4 tabular-nums text-ink-muted">{period?.note}</p>
          </div>
        )}
      </div>

      <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-5 py-2 @[45rem]:px-8">
        <p className="text-caption leading-4 tabular-nums text-ink-muted">
          {fillLabel(t.featureCount, { shown: shown.length, total: features.length })}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {action}
          <Switch checked={differencesOnly} onCheckedChange={setDifferencesOnly} label={t.differencesOnly} />
        </div>
      </div>

      <div role="table" aria-label={t.table(plans.map((p) => p.name))} className="border-t border-line">
        <div role="rowgroup">
          <LayoutGroup id={`${id}-plans`}>
            <div role="row" className={`${cols} grid-rows-[auto_auto_auto]`}>
              <div role="columnheader" className="row-span-3 flex items-end pb-5 ps-5 pe-4 text-caption leading-4 text-ink-muted @[45rem]:ps-8 @max-[34rem]:hidden">
                {featureHeading}
              </div>
              {plans.map((plan) => {
                const on = selected === plan.id;
                return (
                  <div
                    key={plan.id}
                    role="columnheader"
                    className={`relative row-span-3 grid min-w-0 grid-rows-subgrid content-start p-4 transition-colors @[45rem]:p-5 @max-[34rem]:px-3 @max-[34rem]:[&:nth-child(2)]:ps-5 ${edge} ${on ? "bg-inset" : ""}`}
                  >
                    <div>
                      <PlanHeading className="text-body-lg font-medium leading-6 tracking-[-0.01em] text-ink">{plan.name}</PlanHeading>
                      {plan.description && <p className="mt-0.5 text-caption leading-4 text-ink-muted">{plan.description}</p>}
                    </div>
                    <div className="my-4 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                      <RollingNumber value={price(plan)} format={formatPrice} delta={false} announce={false} size="lg" />
                      <span className="whitespace-nowrap text-caption leading-4 text-ink-muted">{priceUnit}</span>
                    </div>
                    <Button variant={on ? "primary" : "secondary"} size="sm" aria-pressed={on} onClick={() => choosePlan(plan)} className="w-full">
                      {on ? t.selected : fillLabel(t.select, { plan: plan.name })}
                    </Button>
                    {on && (
                      <motion.span
                        layoutId="plan-rail"
                        aria-hidden
                        transition={reduce ? { duration: 0 } : springs.glide}
                        className="absolute inset-x-0 -bottom-px h-0.5 bg-signal"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        <div role="rowgroup" className="border-t border-line">
          <AnimatePresence initial={false}>
            {shown.map((feature) => (
              <motion.div
                key={featureKey(feature)}
                role="row"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: { height: springs.glide, opacity: { duration: durations.fast } } }}
                transition={reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.04 } }}
                className={`group ${cols} overflow-hidden border-b border-line last:border-b-0`}
              >
                <div role="rowheader" className="flex min-h-11 min-w-0 items-center py-2.5 ps-5 pe-4 text-ink @[45rem]:ps-8 @max-[34rem]:col-span-full @max-[34rem]:min-h-0 @max-[34rem]:pb-0 @max-[34rem]:pt-2.5 @max-[34rem]:text-caption @max-[34rem]:leading-4 @max-[34rem]:text-ink-muted">
                  {feature.label}
                </div>
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    role="cell"
                    className={`flex min-h-11 min-w-0 items-center px-4 py-2.5 transition-colors @[45rem]:px-5 @max-[34rem]:min-h-0 @max-[34rem]:px-3 @max-[34rem]:pb-2.5 @max-[34rem]:pt-1 @max-[34rem]:[&:nth-child(2)]:ps-5 ${edge} ${
                      selected === plan.id ? "bg-inset text-ink" : "text-ink-muted"
                    }`}
                  >
                    <Value value={feature.values[plan.id]} t={t} />
                  </div>
                ))}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {footnote && (
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line px-5 py-3 text-caption leading-4 text-ink-muted @[45rem]:px-8">
          <p>{footnote}</p>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </section>
  );
}
