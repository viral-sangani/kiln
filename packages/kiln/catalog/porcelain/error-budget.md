# Error budget

Porcelain theme · Blocks · block · original Kiln work

A 30-day SLO's budget: what's left, what went before today and today, and the burn rate over a few windows.

```tsx
import { ErrorBudget } from "@kiln/ui/porcelain/blocks";
```

Search words: SLO, SRE, reliability, uptime, burn rate, error budget, observability.

## Example

```tsx
import { ErrorBudget } from "@kiln/ui/porcelain/blocks";

export default function ErrorBudgetExample() {
  return (
    <ErrorBudget
      headingLevel={3}
      service="Checkout API · availability"
      objective={0.999}
      usedBeforeToday={0.36}
      usedToday={0.06}
      burnRates={[
        { window: "1 hour", rate: 0.8, threshold: 14.4 },
        { window: "6 hours", rate: 2.1, threshold: 6 },
        { window: "3 days", rate: 1.2, threshold: 1 },
      ]}
    />
  );
}
```

## API

### ErrorBudget

`ErrorBudget(props: ErrorBudgetProps)`. Defaults: `windowDays = 30`, `burnRates = []`, `title = "Error budget"`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
export interface ErrorBudgetProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** The objective as a fraction, e.g. 0.999 for 99.9%. */
  objective: number;
  /** Days in the SLO window (30). */
  windowDays?: number;
  /** Share of the budget spent before today, 0 to 1. */
  usedBeforeToday: number;
  /** Share of the budget spent today so far, 0 to 1. */
  usedToday: number;
  burnRates?: BurnRate[];
  /** The service the objective covers, shown under the title. */
  service?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface BurnRate {
  /** The look-back window, e.g. "1 hour". */
  window: string;
  /** How fast the budget is going: 1 spends it exactly over the SLO window, 2 in half of it. */
  rate: number;
  /** The rate that pages someone for this window, e.g. 14.4 for an hour. */
  threshold: number;
}
```

Live demo: https://kiln.sidemaxx.ing/blocks/error-budget. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/error-budget.tsx`.
