# Customer summary

Liquid Glass theme · Blocks · block · original Kiln work

Customers, repeat rate and average order over the top customers ranked by spend.

```tsx
import { CustomerSummary } from "@kiln/ui/glass/blocks";
```

Search words: customers, top customers, repeat rate, average order value, ecommerce analytics, ranking.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { CustomerSummary } from "@kiln/ui/glass/blocks";

export default function CustomerSummaryExample() {
  return (
    <CustomerSummary
      headingLevel={3}
      description="Last 30 days, vs the 30 before"
      customers={1_284}
      customersDelta={8.2}
      repeatRate={0.38}
      repeatRateDelta={2.4}
      averageOrder={86.4}
      averageOrderDelta={-1.8}
      top={[
        { id: "c1", name: "Harbor & Pine", orders: 42, spend: 48_210 },
        { id: "c2", name: "Okafor Studio", orders: 31, spend: 36_940 },
        { id: "c3", name: "Lumen Bakery", orders: 58, spend: 29_115 },
        { id: "c4", name: "Teodora Ilić", orders: 12, spend: 18_402 },
        { id: "c5", name: "Fieldnote Supply", orders: 19, spend: 15_770 },
        { id: "c6", name: "Marlow & Co.", orders: 9, spend: 9_880 },
      ]}
    />
  );
}
```

## API

### CustomerSummary

`CustomerSummary(props: CustomerSummaryProps)`. Defaults: `limit = 5`, `currency = "USD"`, `locale = "en-US"`, `title = "Customers"`, `headingLevel = 2`, `className = ""`.

```ts
export interface CustomerSummaryProps {
  /** Customers who ordered in the period. */
  customers: number;
  /** Change against the last period in percent, e.g. 8.2. */
  customersDelta?: number;
  /** Share of customers who ordered more than once, 0 to 1. */
  repeatRate: number;
  /** Change in points, e.g. 2.4 for +2.4 pts. */
  repeatRateDelta?: number;
  /** Average order value, in `currency`. */
  averageOrder: number;
  /** Change against the last period in percent. */
  averageOrderDelta?: number;
  /** Ranked by spend for you, highest first. */
  top: TopCustomer[];
  /** How many top customers to list (5). */
  limit?: number;
  currency?: string;
  locale?: string;
  title?: ReactNode;
  /** Muted line under the title, e.g. "Last 30 days, vs the 30 before". */
  description?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  className?: string;
}
```

### Types

```ts
export interface TopCustomer {
  id: string;
  name: string;
  /** Photo URL; the initial shows without one. */
  src?: string;
  /** Orders in the period. */
  orders: number;
  /** Spend in the period, in `currency`. */
  spend: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/customer-summary.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/customer-summary` in the playground.
