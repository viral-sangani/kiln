# Block parts

Liquid Glass theme · Blocks · block · original Kiln work

The pieces every block is built from, for making your own: Panel (a titled card), Delta (a signed change) and Sparkline (a small trend line).

```tsx
import { Panel, Delta, Sparkline } from "@kiln/ui/glass/blocks";
```

Search words: card, panel, section card, delta, trend, sparkline, KPI tile, dashboard card.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { Delta, Panel, Sparkline } from "@kiln/ui/glass/blocks";

const SIGNUPS = [72, 75, 71, 80, 84, 79, 88, 86, 91, 95, 90, 98, 101, 104];

export default function PartsExample() {
  return (
    <Panel level={3} title="Signups" description="Last 14 days" action={<Delta value={8.2} comparison="vs prior 14 days" />}>
      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink tabular-nums">1,284</p>
        <Sparkline values={SIGNUPS} width={140} height={40} label="Daily signups rose from 72 to 104 over 14 days" />
      </div>
    </Panel>
  );
}
```

## API

### Panel

The card every block sits in: a panel surface, the resting shadow and the panel radius.

`Panel(props: PanelProps)`. Defaults: `level = 2`, `padding = "md"`, `className = ""`.

```ts
export interface PanelProps extends Omit<ComponentProps<"section">, "title"> {
  /** The panel's heading. It also names the section for assistive tech. */
  title?: ReactNode;
  /** Muted line under the title, e.g. the period. */
  description?: ReactNode;
  /** One action or status at the top right. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  level?: HeadingLevel;
  /** Inner padding: "md" is 20px, "lg" is 24px, "none" leaves it to the content. */
  padding?: "none" | "md" | "lg";
}
```

### Delta

A signed change with an arrow, green when it is good news and red when it is not.

`Delta(props: DeltaProps)`. Defaults: `goodDirection = "up"`, `unit = "%"`, `className = ""`.

```ts
export interface DeltaProps {
  /** The change in percent, as StatCard takes it: 12.4 reads "+12.4%". With `unit`, 2.1 reads "+2.1 pts". */
  value: number;
  /** Which way is good news: "up" for revenue, "down" for costs. Sets green or red. */
  goodDirection?: "up" | "down";
  /** Replaces the percent sign, e.g. " pts". */
  unit?: string;
  /** Muted text after the change, e.g. "vs yesterday". */
  comparison?: string;
  className?: string;
}
```

### Sparkline

A small trend line with a soft fill, coloured by the first data colour.

`Sparkline(props: SparklineProps)`. Defaults: `width = 96`, `height = 28`, `className = ""`.

```ts
export interface SparklineProps {
  values: number[];
  /** Pixel size of the drawing (it scales to its box). */
  width?: number;
  height?: number;
  /** Accessible description; leave it out when nearby text already says the same. */
  label?: string;
  className?: string;
}
```

### Types

```ts
/** Heading level for a block's title, so it fits the page's outline. */
export type HeadingLevel = 2 | 3 | 4;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/parts.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/parts` in the playground.
