# Timeline scrubber

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A horizontal timeline of event cards around a fixed playhead that you drag, flick, swipe or step through with the arrow keys.

```tsx
import { TimelineScrubber, timelineScrubberGeometry, timelineScrubberX, timelineScrubberScale, timelineScrubberYears } from "@kiln/ui/glass";
```

Search words: timeline, history, release history, scrubber, carousel timeline, milestones, changelog.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { TimelineScrubber, type TimelineScrubberEvent } from "@kiln/ui/glass";

/* Timeline scrubber: a product's release history, each card with a small chart of the week after. */
function Bars({ values, tone }: { values: number[]; tone: string }) {
  return (
    <div className="flex h-full items-end gap-1.5 p-4">
      {values.map((value, i) => (
        <span key={i} className={`flex-1 rounded-t-micro ${tone}`} style={{ height: `${value}%` }} />
      ))}
    </div>
  );
}

const RELEASES: TimelineScrubberEvent[] = [
  { id: "alpha", date: "2023-02-14", title: "Private alpha", media: <Bars values={[12, 18, 16, 24, 30, 28, 34]} tone="bg-viz-1" />, meta: "40 testers" },
  { id: "editor", date: "2023-06-02", title: "The new editor", media: <Bars values={[30, 34, 42, 40, 52, 58, 61]} tone="bg-viz-2" />, meta: "2.1k sign-ups" },
  { id: "beta", date: "2023-11-20", title: "Public beta", media: <Bars values={[40, 55, 62, 70, 68, 76, 84]} tone="bg-viz-3" />, meta: "9.8k sign-ups" },
  { id: "teams", date: "2024-03-04", title: "Teams and roles", media: <Bars values={[52, 50, 58, 66, 72, 70, 78]} tone="bg-viz-4" />, meta: "312 teams" },
  { id: "mobile", date: "2024-09-17", title: "Mobile apps", media: <Bars values={[44, 60, 74, 80, 86, 90, 94]} tone="bg-viz-5" />, meta: "4.6★ average" },
  { id: "v2", date: "2025-04-08", title: "Version 2.0", media: <Bars values={[60, 66, 78, 84, 88, 92, 98]} tone="bg-viz-1" />, meta: "1.2M pages" },
];

export default function TimelineScrubberExample() {
  return <TimelineScrubber events={RELEASES} defaultValue="beta" height={440} aria-label="Release history" />;
}
```

## API

### TimelineScrubber

A horizontal timeline of event cards around a fixed playhead. Drag, flick, swipe or use the arrow keys to move
through it; the card at the playhead is full size and the others shrink and fade behind, with year numerals
drifting in the background.

`TimelineScrubber(props: TimelineScrubberProps)`. Defaults: `itemWidth = 340`, `height = 480`, `years = true`, `ruler = true`, `cables = true`, `locale = "en-US"`, `formatYear = yearOf`, `className = ""`.

```ts
export interface TimelineScrubberProps extends Omit<ComponentProps<"section">, "children" | "defaultValue" | "onChange" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"> {
  /** The events, in date order, each a card along the track. */
  events: TimelineScrubberEvent[];
  /** The id of the event at the playhead (controlled). */
  value?: string;
  /** The event at the playhead on first render (uncontrolled). Defaults to the first event. */
  defaultValue?: string;
  /** Called with the event id when another event reaches the playhead. */
  onValueChange?: (id: string) => void;
  /** Card width in px at full size; it shrinks to fit narrow stages. */
  itemWidth?: number;
  /** Stage height in px. */
  height?: number;
  /** Large year numerals drifting behind the cards. */
  years?: boolean;
  /** A group of ticks in each gap between cards. */
  ruler?: boolean;
  /** Lines fanning from the top and bottom centre to the cards near the playhead. */
  cables?: boolean;
  /** Formats the date on each card. Defaults to a short date like "Mar 4 ’24" in `locale`. */
  formatDate?: (date: Date) => string;
  /** BCP 47 locale for the default date, e.g. "fr-FR" (default "en-US"). */
  locale?: string;
  /** Formats the year numerals. Defaults to a two-digit year like "’24". */
  formatYear?: (date: Date) => string;
  /** Replace the spoken words, e.g. { label: "Release history" }. */
  labels?: Partial<TimelineScrubberLabels>;
}
```

### Also exported

```ts
/** The layout for a stage: about a third of it per card on desktop, more on phones, so neighbours show beside it. */
function timelineScrubberGeometry(stageWidth: number, itemWidth = 340): TimelineScrubberGeometry

/** A card's centre from the stage centre at `offset` events from the playhead. The first step leaves the same gap beside the full-size card as between the smaller ones. */
function timelineScrubberX(offset: number, { step, near }: Pick<TimelineScrubberGeometry, "step" | "near">): number

/** A card's scale at `offset` events from the playhead. */
function timelineScrubberScale(offset: number): number

/** One numeral per year, centred on the boundary where that year begins (the first at the first event). */
function timelineScrubberYears(dates: Date[], format: (date: Date) => string = yearOf): { key: string; label: string; position: number }[]
```

### Types

```ts
export interface TimelineScrubberEvent {
  /** Stable identity, used for `value`, e.g. "launch". */
  id: string;
  /** An ISO date string or a Date, read in UTC, e.g. "2024-03-04". */
  date: string | Date;
  /** The card's heading, cut to one line, e.g. "Public beta". */
  title: string;
  /** A picture or chart inside the card. Keep it non-interactive: the card itself is the button. */
  media?: ReactNode;
  /** A line under the media: a stat, a tag, a count, e.g. "1,204 sign-ups". */
  meta?: ReactNode;
}

export interface TimelineScrubberLabels {
  /** The timeline's spoken name when there is no aria-label. */
  label: string;
  /** How to move, read after the name. */
  hint: string;
}

/** Where cards sit and how far apart, for a stage `stageWidth` wide. */
export interface TimelineScrubberGeometry {
  /** Track px per event. */
  step: number;
  /** Card width at full size. */
  cardWidth: number;
  /** From the centred card's centre to a neighbour's. */
  near: number;
  /** Half the stage width. */
  halfWidth: number;
  /** The gap between two cards. */
  gap: number;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/timeline-scrubber. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/timeline-scrubber.tsx`.
