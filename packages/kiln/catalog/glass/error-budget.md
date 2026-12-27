# Error budget

Liquid Glass theme · Blocks · block · original Kiln work

A 30-day SLO's budget: what's left, what went before today and today, and the burn rate over a few windows.

```tsx
import { ErrorBudget } from "@kilnui/react/glass/blocks";
```

Search words: SLO, SRE, reliability, uptime, burn rate, error budget, observability.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { ErrorBudget } from "@kilnui/react/glass/blocks";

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
  /** Replaces the words the card writes itself, e.g. `{ left: "übrig" }`. */
  labels?: Partial<ErrorBudgetLabels>;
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

/** Every word the card writes itself, for translation. */
export interface ErrorBudgetLabels {
  /** The badge on the objective: "{objective} · {days} days". */
  objective: string;
  /** After the share left: "left". */
  left: string;
  /** The time left: "{left} of {budget}". */
  timeLeft: string;
  /** The time over when the budget is spent: "Over by {time}". */
  over: string;
  /** The state when nothing is left: "Spent". */
  spent: string;
  /** The state under a quarter left: "Running low". */
  runningLow: string;
  /** The state otherwise: "Healthy". */
  healthy: string;
  /** Names the bar: "{before} used before today, {today} used today, {left} left". */
  bar: string;
  /** The bar's first key: "Before today {share} · {time}". */
  beforeToday: string;
  /** The bar's second key: "Today {share} · {time}". */
  today: string;
  /** The table's caption: "Burn rate". */
  burnRate: string;
  /** The table's hidden column names: "Window", "Rate", "Pages at" and "State". */
  window: string;
  rate: string;
  pagesAt: string;
  state: string;
  /** The threshold cell; the words around `{rate}` hide in a narrow card: "pages at {rate}". */
  pagesAtRate: string;
  /** A window that pages someone: "Paging". */
  paging: string;
  /** A window burning faster than the budget allows: "Fast". */
  fast: string;
  /** A window within budget: "Normal". */
  normal: string;
  /** Writes a length of time: 402 → "6m 42s". */
  duration: (seconds: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/error-budget. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/error-budget.tsx`.
