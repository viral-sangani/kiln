# Data tests

Liquid Glass theme · Blocks · block · original Kiln work

Last night's data tests: how many failed of how many ran, and each failing test with its model and failed rows.

```tsx
import { DataTests } from "@kiln/ui/glass/blocks";
```

Search words: data quality, dbt tests, failing tests, data pipeline, warehouse checks, data observability.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { DataTests } from "@kiln/ui/glass/blocks";

export default function DataTestsExample() {
  return (
    <DataTests
      headingLevel={3}
      ranAt="Last night, 2:00 AM"
      durationSeconds={1_284}
      total={312}
      visible={4}
      failing={[
        { id: "t1", name: "not_null_orders_customer_id", model: "orders", rows: 17, href: "#t1" },
        { id: "t2", name: "unique_payments_payment_id", model: "payments", rows: 4, href: "#t2" },
        { id: "t3", name: "accepted_values_orders_status", model: "orders", rows: 212, href: "#t3" },
        { id: "t4", name: "freshness_events_loaded_at", model: "raw_events", rows: 1, severity: "warn", href: "#t4" },
        { id: "t5", name: "relationships_refunds_order_id", model: "refunds", rows: 3, href: "#t5" },
        { id: "t6", name: "row_count_sessions_daily", model: "sessions_daily", rows: 1, severity: "warn", href: "#t6" },
      ]}
    />
  );
}
```

## API

### DataTests

`DataTests(props: DataTestsProps)`. Defaults: `visible = 5`, `title = "Data tests"`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
export interface DataTestsProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Tests that ran. */
  total: number;
  /** Tests that did not pass. Errors are listed first, then by failed rows. */
  failing: FailingTest[];
  /** When the run happened, e.g. "Last night, 2:00 AM". */
  ranAt?: ReactNode;
  /** How long the run took, in seconds. */
  durationSeconds?: number;
  /** Rows listed before "Show all" (5). */
  visible?: number;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface FailingTest {
  id: string;
  /** The test, e.g. "not_null_orders_customer_id". Set in the mono face. */
  name: string;
  /** The model or table it checks. */
  model: string;
  /** Rows that failed the test. */
  rows: number;
  /** "error" fails the run; "warn" only flags it. Default "error". */
  severity?: "error" | "warn";
  /** Makes the row a link, e.g. to the failing rows. */
  href?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/data-tests. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/data-tests.tsx`.
