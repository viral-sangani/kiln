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
import { StatusBar, type StatusBarDatum } from "@kiln/ui/glass";

/* Status bar: the public API's last 90 days, one bar a day, ending Dec 11 2026. */
const INCIDENTS: Record<number, Omit<StatusBarDatum, "label">> = {
  9: { status: "degraded", description: "Slow responses from the EU region for 40 minutes" },
  31: { status: "maintenance", description: "Database upgrade, 02:00 to 02:30 UTC" },
  47: { status: "outage", description: "Webhook delivery stopped for 18 minutes" },
  48: { status: "degraded", description: "Webhook backlog cleared by 09:10 UTC" },
  70: { status: "unknown", description: "Monitoring gap; no checks recorded" },
  83: { status: "degraded", description: "Elevated error rate on file uploads" },
};

const API_DAYS: StatusBarDatum[] = Array.from({ length: 90 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 8, 13 + i));
  const label = day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { label, ...(INCIDENTS[i] ?? { status: "operational" }) };
});

export default function StatusBarExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <StatusBar title="Public API" description="99.96% uptime over the last 90 days" label="Public API status, Sep 13 to Dec 11, 2026" data={API_DAYS} counts />
    </div>
  );
}
```

## API

### StatusBar

A row of slim bars, one per period, coloured by status: an uptime history for a status page or a service card.

`StatusBar(props: StatusBarProps)`. Defaults: `statuses = STATUS_BAR_STATUSES`, `defaultActive = null`, `legend = true`, `counts = false`, `endLabels = true`, `height = 32`, `emptyLabel = "No status data yet"`, `className = ""`.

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
  /** Shown in place of the bar when there is no data (default "No status data yet"). */
  emptyLabel?: string;
}
```

### Also exported

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/status-bar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/status-bar` in the playground.
