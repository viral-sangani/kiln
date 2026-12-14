# Sales today

Liquid Glass theme · Blocks · block · original Kiln work

Today's running total and change so far, over hourly sales drawn inside yesterday's.

```tsx
import { SalesToday } from "@kiln/ui/glass/blocks";
```

Search words: today's sales, hourly chart, intraday, compare to yesterday, live sales, revenue.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { SalesToday } from "@kiln/ui/glass/blocks";

const YESTERDAY = [210, 140, 90, 70, 60, 110, 260, 520, 840, 1120, 1310, 1420, 1580, 1490, 1360, 1290, 1340, 1450, 1620, 1710, 1530, 1120, 760, 420];

const TODAY = [240, 150, 110, 60, 80, 130, 300, 610, 910, 1260, 1390, 1510, 1690, 1580, 920];

export default function SalesTodayExample() {
  return <SalesToday headingLevel={3} today={TODAY} yesterday={YESTERDAY} orders={214} />;
}
```

## API

### SalesToday

`SalesToday(props: SalesTodayProps)`. Defaults: `currency = "USD"`, `locale = "en-US"`, `live = true`, `title = "Sales today"`, `headingLevel = 2`, `className = ""`.

```ts
export interface SalesTodayProps {
  /** Sales per hour today, from midnight. The last value is the hour in progress. */
  today: number[];
  /** Sales for each of yesterday's 24 hours. */
  yesterday: number[];
  /** Orders so far today, shown under the total. */
  orders?: number;
  currency?: string;
  locale?: string;
  /** Shows a Live badge (default true). */
  live?: boolean;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  className?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/sales-today.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/sales-today` in the playground.
