# Plan comparison

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

Two or three plans side by side with a billing switch whose prices roll, a feature list that can hide shared rows, and a button to choose a plan.

```tsx
import { PlanComparison } from "@kiln/ui/glass/blocks";
```

Search words: pricing table, plan picker, compare plans, pricing comparison, monthly yearly toggle, upgrade, subscription tiers.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import {
  PlanComparison,
  type PlanComparisonFeature,
  type PlanComparisonPlan,
} from "@kiln/ui/glass/blocks";

const PC_PLANS: PlanComparisonPlan[] = [
  { id: "team", name: "Team", description: "For a team sharing one workspace", prices: { monthly: 12, yearly: 10 } },
  { id: "studio", name: "Studio", description: "For a studio with clients", prices: { monthly: 24, yearly: 20 } },
];

const PC_FEATURES: PlanComparisonFeature[] = [
  { label: "Projects", values: { team: "Unlimited", studio: "Unlimited" } },
  { label: "Workspaces", values: { team: "1", studio: "3 workspaces" } },
  { label: "Client portals", values: { team: false, studio: true } },
  { label: "Invoices from tracked time", values: { team: true, studio: true } },
  { label: "Approvals", values: { team: "One reviewer", studio: "Multi-step" } },
  { label: "Audit log", values: { team: "30 days", studio: "1 year" } },
  { label: "Single sign-on", values: { team: false, studio: true } },
  { label: "Support", values: { team: "Email", studio: "Priority, with a named contact" } },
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
      description="Every plan includes unlimited projects and tracked hours."
      footnote="Prices are per person and exclude VAT."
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

`PlanComparison(props: PlanComparisonProps)`. Defaults: `billingOptions = DEFAULT_BILLING`, `defaultSelected = null`, `defaultDifferencesOnly = false`, `formatPrice = usd`, `priceUnit = "per seat / month"`, `featureHeading = "What changes"`, `title = "Compare plans"`, `headingLevel = 2`, `className = ""`.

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
  /** Formats a price, e.g. `(n) => "€" + n`. Default US dollars without cents. */
  formatPrice?: (amount: number) => string;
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/plan-comparison.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/plan-comparison` in the playground.
