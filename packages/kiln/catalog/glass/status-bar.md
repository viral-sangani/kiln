# Status bar

Liquid Glass theme · Charts · component · ported from beUI (MIT)

One bar per day coloured by status, like an uptime history on a status page, with a legend and incident notes.

```tsx
import { StatusBar, STATUS_BAR_STATUSES } from "@kiln/ui/glass";
```

Search words: uptime bar, status page, uptime history, incident timeline, health bar, availability chart, SLA history.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { StatusBar, type StatusBarDatum, type StatusBarStatus } from "@kiln/ui/glass";

/* Status bar: how the Settle–Carlisle line ran each day for the 90 days to December 11, 2026. */
const STATUSES: StatusBarStatus[] = [
  { id: "good", label: "Good service", tone: "positive" },
  { id: "delays", label: "Minor delays", tone: "caution" },
  { id: "closed", label: "Line closed", tone: "critical" },
  { id: "works", label: "Engineering works", tone: "accent" },
];
const DAYS_OUT: Record<number, Omit<StatusBarDatum, "label">> = {
  12: { status: "delays", description: "Speed limit over Ribblehead viaduct in high winds" },
  27: { status: "works", description: "Track renewal between Appleby and Kirkby Stephen" },
  28: { status: "works", description: "Track renewal between Appleby and Kirkby Stephen" },
  51: { status: "closed", description: "Flooding at Armathwaite after Storm Bram" },
  52: { status: "closed", description: "Landslip clearance near Armathwaite" },
  53: { status: "delays", description: "Single-line working past the landslip" },
  74: { status: "delays", description: "Snow at Dent, the highest station on the line" },
  86: { status: "delays", description: "Leaf fall slowing trains through Garsdale" },
};
const LINE_DAYS: StatusBarDatum[] = Array.from({ length: 90 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 8, 13 + i));
  const label = day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { label, ...(DAYS_OUT[i] ?? { status: "good" }) };
});

export default function LineStatus() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <StatusBar
        title="Settle–Carlisle line"
        description="82 of the last 90 days with a good service"
        label="Settle to Carlisle line, service each day, Sep 13 to Dec 11, 2026"
        data={LINE_DAYS}
        statuses={STATUSES}
        counts
      />
    </div>
  );
}
```

## API

### StatusBar

A row of slim bars, one per period, coloured by status: an uptime history for a status page or a service card.

`StatusBar(props: StatusBarProps)`. Defaults: `statuses = STATUS_BAR_STATUSES`, `defaultActive = null`, `legend = true`, `counts = false`, `endLabels = true`, `height = 32`, `locale = "en-US"`, `className = ""`.

```ts
export interface StatusBarProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One entry per period, oldest first. The bar never fills in or merges periods. */
  data: StatusBarDatum[];
  /** The statuses periods can have (default operational, degraded, outage, maintenance and no data). */
  statuses?: StatusBarStatus[];
  /** The inspected period, by index (controlled). */
  active?: number | null;
  /** The inspected period at first, by index (uncontrolled). */
  defaultActive?: number | null;
  /** Called with the period under the pointer or the arrow keys, or null when it leaves. */
  onActiveChange?: (index: number | null) => void;
  /** The legend of statuses under the bar (default true). */
  legend?: boolean;
  /** How many periods have each status, after its name in the legend (default false). */
  counts?: boolean;
  /** The first and last period's labels under the bar (default true). */
  endLabels?: boolean;
  /** The bar's height in px (default 32). */
  height?: number;
  /** Names the bar for screen readers, e.g. "API status, last 90 days". Defaults to the title. */
  label?: string;
  /** Heading above the bar, e.g. "API". */
  title?: string;
  /** Line under the title, e.g. "99.92% uptime · Last 90 days". */
  description?: string;
  /** Replaces any of the words the bar writes, e.g. `{ empty: "No gauge readings yet" }`. The statuses' own names come from `statuses`. */
  labels?: Partial<StatusBarLabels>;
  /** Locale for the counts, e.g. "ar-EG" (default "en-US"). The bar keeps time running left to right on a right-to-left page. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Status bar writes or reads out. `{name}`, `{from}` and the rest are filled in. */
const statusBarLabels // 9 keys

/** The statuses a status bar uses unless you pass your own. */
const STATUS_BAR_STATUSES: StatusBarStatus[] = [
  { id: "operational", label: "Operational", tone: "positive" },
  { id: "degraded", label: "Degraded", tone: "caution" },
  { id: "outage", label: "Outage", tone: "critical" },
  { id: "maintenance", label: "Maintenance", tone: "accent" },
  { id: "unknown", label: "No data", tone: "neutral" },
]
```

### Types

```ts
/** The colour a status takes: Kiln's status tones, the accent, or a neutral grey for no data. */
export type StatusBarTone = "positive" | "caution" | "critical" | "accent" | "neutral";

export interface StatusBarStatus {
  /** The key a period's `status` points to, e.g. "degraded". */
  id: string;
  /** Its name in the legend, the tooltip and the table, e.g. "Degraded performance". */
  label: string;
  /** Its colour (default "neutral"). */
  tone?: StatusBarTone;
  /** Any CSS color in place of the tone, e.g. "var(--kiln-viz-4)". */
  color?: string;
}

export interface StatusBarDatum {
  /** The period as people read it, e.g. "Dec 3" or "14:00–15:00". */
  label: string;
  /** The `id` of its status, e.g. "operational". An id not in `statuses` draws as neutral. */
  status: string;
  /** An extra line under the status, e.g. "Elevated error rates in eu-west for 18 minutes". */
  description?: string;
}

export type StatusBarLabels = typeof statusBarLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/status-bar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/status-bar.tsx`.
