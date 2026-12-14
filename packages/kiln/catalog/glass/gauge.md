# Gauge

Liquid Glass theme · Charts · component · ported from Arc (MIT)

A reading on a half or three-quarter arc, with status bands, a target tick and a label.

```tsx
import { Gauge } from "@kiln/ui/glass";
```

Search words: meter, dial, speedometer, radial gauge, progress arc, KPI gauge, threshold.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Gauge } from "@kiln/ui/glass";

export default function GaugeExample() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-6 rounded-panel bg-panel p-5 shadow-resting">
      <Gauge
        label="CPU usage"
        description="api-eu-1 · last 5 minutes"
        value={72}
        target={80}
        targetLabel="Alert at"
        thresholds={[
          { from: 0, tone: "success", label: "Healthy" },
          { from: 60, tone: "warning", label: "Busy" },
          { from: 85, tone: "danger", label: "Overloaded" },
        ]}
        size={184}
      />
      <Gauge
        label="Storage"
        description="Team plan · 2 TB"
        variant="three-quarter"
        value={1.42}
        max={2}
        format={(v) => `${v.toFixed(2)} TB`}
        size={164}
      />
    </div>
  );
}
```

## API

### Gauge

`Gauge(props: GaugeProps)`. Defaults: `min = 0`, `max = 100`, `targetLabel = "Target"`, `tone = "accent"`, `variant = "half"`, `size = 200`, `className = ""`.

```ts
export interface GaugeProps extends Omit<ComponentProps<"div">, "children"> {
  /** The reading, e.g. 72. */
  value: number;
  /** Start of the scale (default 0). */
  min?: number;
  /** End of the scale (default 100). */
  max?: number;
  /** What is measured, under the gauge and as the meter's name, e.g. "CPU usage". */
  label: string;
  /** A detail line under the label, e.g. "8 cores · last 5 minutes". */
  description?: string;
  /** A tick across the arc, e.g. 80 for a goal or limit. */
  target?: number;
  /** Names the tick in the readout and for screen readers (default "Target"). */
  targetLabel?: string;
  /** Status bands, e.g. `[{ from: 0, tone: "success", label: "Healthy" }, { from: 80, tone: "danger", label: "High load" }]`. */
  thresholds?: GaugeThreshold[];
  /** The arc's colour when no band applies (default "accent"). */
  tone?: GaugeTone;
  /** A half circle (default) or a three-quarter ring, open at the bottom. */
  variant?: "half" | "three-quarter";
  /** Width in px (default 200); the arc and type scale with it. */
  size?: number;
  /** Formats the readout, the scale ends and the spoken value. Default: the share of the range, e.g. "72%". */
  format?: (value: number) => string;
}
```

### Types

```ts
export type GaugeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface GaugeThreshold {
  /** Where the band starts on the scale, e.g. 80. It runs to the next band, or to `max`. */
  from: number;
  /** The band's colour, and the arc's while the value is in it. */
  tone: GaugeTone;
  /** Names the state, so it never rests on colour alone, e.g. "High load". */
  label: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/gauge.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/gauge` in the playground.
