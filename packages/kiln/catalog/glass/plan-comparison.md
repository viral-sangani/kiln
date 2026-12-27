# Plan comparison

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

Two or three plans side by side with a billing switch whose prices roll, a feature list that can hide shared rows, and a button to choose a plan.

```tsx
import { PlanComparison } from "@kilnui/react/glass/blocks";
```

Search words: pricing table, plan picker, compare plans, pricing comparison, monthly yearly toggle, upgrade, subscription tiers.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import {
  PlanComparison,
  type PlanComparisonFeature,
  type PlanComparisonPlan,
} from "@kilnui/react/glass/blocks";

// Plans for Slotted, a booking app for studios and clinics. Prices and limits are made up.
const PC_PLANS: PlanComparisonPlan[] = [
  { id: "solo", name: "Solo", description: "For one person taking bookings", prices: { monthly: 12, yearly: 10 } },
  { id: "studio", name: "Studio", description: "For a team with rooms and staff to schedule", prices: { monthly: 30, yearly: 25 } },
];

const PC_FEATURES: PlanComparisonFeature[] = [
  { label: "Booking pages", values: { solo: "1", studio: "Unlimited" } },
  { label: "Staff calendars", values: { solo: "1", studio: "Up to 15" } },
  { label: "Rooms and equipment", values: { solo: false, studio: true } },
  { label: "Text message reminders", values: { solo: "100 a month", studio: "1,000 a month" } },
  { label: "Deposits at booking", values: { solo: true, studio: true } },
  { label: "Waitlist for full classes", values: { solo: false, studio: true } },
  { label: "Booking history", values: { solo: "1 year", studio: "Unlimited" } },
  { label: "Support", values: { solo: "Email", studio: "Chat, weekdays 8–8" } },
];

const PC_BILLING = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", note: "Two months free when you pay for a year" },
];

export default function PlanComparisonExample() {
  return (
    <PlanComparison
      plans={PC_PLANS}
      features={PC_FEATURES}
      billingOptions={PC_BILLING}
      description="Both plans take unlimited bookings, with no fee per appointment."
      priceUnit="per location / month"
      footnote="Prices exclude VAT."
    />
  );
}
```

## API

### PlanComparison

The plans side by side for a pricing page: each plan's name, who it is for, its price for the chosen billing period
(it counts to the new figure when the period changes) and a Select button; under them, a matrix of what each plan
includes. "Show differences only" folds away the rows every plan shares. On a narrow card each feature's name sits
above its values. Unlike Comparison table, which sets your product against competitors, this compares your own
plans, with prices and a choice.

`PlanComparison(props: PlanComparisonProps)`. Defaults: `billingOptions = DEFAULT_BILLING`, `defaultSelected = null`, `defaultDifferencesOnly = false`, `locale = "en-US"`, `priceUnit = "per seat / month"`, `featureHeading = "What changes"`, `title = "Compare plans"`, `headingLevel = 2`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/plan-comparison. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/plan-comparison.tsx`.
