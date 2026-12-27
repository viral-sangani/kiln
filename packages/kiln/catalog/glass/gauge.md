# Gauge

Liquid Glass theme · Charts · component · ported from Arc (MIT)

A reading on a half or three-quarter arc, with status bands, a target tick and a label.

```tsx
import { Gauge } from "@kilnui/react/glass";
```

Search words: meter, dial, speedometer, radial gauge, progress arc, KPI gauge, threshold.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Gauge } from "@kilnui/react/glass";

// Gauge: is the Wye about to flood? The river reading beside the bands the flood service uses, and the reservoir upstream.
export default function FloodWatch() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-6 rounded-panel bg-panel p-5 shadow-resting">
      <Gauge
        label="Wye at Hereford"
        description="River level · 07:45"
        value={4.62}
        min={0}
        max={6}
        target={5.1}
        labels={{ target: "Flood warning at" }}
        thresholds={[
          { from: 0, tone: "success", label: "Normal" },
          { from: 3.8, tone: "warning", label: "Flood alert" },
          { from: 5.1, tone: "danger", label: "Flood warning" },
        ]}
        format={(v) => `${v.toFixed(2)} m`}
        size={184}
      />
      <Gauge label="Elan Valley reservoirs" description="Storage, share of capacity" variant="three-quarter" value={93} size={164} />
    </div>
  );
}
```

## API

### Gauge

`Gauge(props: GaugeProps)`. Defaults: `min = 0`, `max = 100`, `tone = "accent"`, `variant = "half"`, `size = 200`, `locale = "en-US"`, `className = ""`.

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
  /** Replaces any of the words the gauge writes, e.g. `{ target: "Flood warning" }`. */
  labels?: Partial<GaugeLabels>;
  /** Locale for the default percentage, e.g. "de-DE" (default "en-US"). The arc fills left to right on a right-to-left page too. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Gauge writes. */
const gaugeLabels = {
  /** Names the `target` tick in the detail line and for screen readers. */
  target: "Target",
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

export type GaugeLabels = typeof gaugeLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/gauge. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/gauge.tsx`.
