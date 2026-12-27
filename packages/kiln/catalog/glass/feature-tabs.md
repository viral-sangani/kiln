# Feature tabs

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

A list of features beside a large preview that moves on by itself until someone picks a tab.

```tsx
import { FeatureTabs } from "@kilnui/react/glass";
```

Search words: features section, product tour, feature showcase, tabs with preview, landing page.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { FeatureTabs } from "@kilnui/react/glass";
import { CalendarClock, MapPin, Wheat } from "lucide-react";

// What the bakery's online shop does, each with a small picture of it.
const WEEK = [
  { day: "Sat 14", loaf: "White sourdough", state: "Baked" },
  { day: "Sat 21", loaf: "White sourdough", state: "Paused" },
  { day: "Sat 28", loaf: "Dark rye", state: "Next" },
];

function WeeklyPreview() {
  return (
    <ul aria-label="Weekly order" className="grid w-full max-w-[320px] gap-2">
      {WEEK.map((w) => (
        <li key={w.day} className="flex items-center justify-between gap-3 rounded-control bg-panel px-4 py-3 shadow-resting">
          <span className="min-w-0">
            <span className="block text-label font-medium leading-5 text-ink">{w.day}</span>
            <span className="block text-caption leading-4 text-ink-muted">{w.loaf}</span>
          </span>
          <span className="text-caption leading-4 text-ink-muted">{w.state}</span>
        </li>
      ))}
    </ul>
  );
}

const INGREDIENTS = ["Stoneground rye flour", "Water", "Rye starter", "Sea salt", "Caraway"];

function IngredientsPreview() {
  return (
    <figure className="w-full max-w-[320px] rounded-control bg-panel p-4 shadow-resting">
      <figcaption className="text-body font-medium leading-5 text-ink">Dark rye, 800 g</figcaption>
      <ul className="mt-2 grid gap-1 text-label leading-5 text-ink-muted">
        {INGREDIENTS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="mt-3 text-caption leading-4 text-ink-muted">Contains rye (gluten). Baked where sesame is used.</p>
    </figure>
  );
}

function CollectionPreview() {
  return (
    <div className="flex w-full max-w-[320px] flex-col gap-3 rounded-control bg-panel p-4 shadow-resting">
      <p className="text-body font-medium leading-5 text-ink">Collect on Saturday</p>
      <div aria-hidden className="grid grid-cols-3 gap-2">
        {["8:00", "9:00", "10:00"].map((slot, i) => (
          <span key={slot} className={`grid h-9 place-items-center rounded-control text-label ${i === 1 ? "bg-contrast text-on-contrast" : "bg-inset text-ink"}`}>
            {slot}
          </span>
        ))}
      </div>
      <p className="text-caption leading-4 text-ink-muted">The shop on Mill Lane, side door if the front is busy.</p>
    </div>
  );
}

export default function FeatureTabsExample() {
  return (
    <FeatureTabs
      aria-label="What the shop does"
      panelHeight={260}
      items={[
        {
          id: "weekly",
          title: "Weekly orders",
          icon: <CalendarClock aria-hidden />,
          description: "Choose your loaf once. Pause any week before Friday evening.",
          preview: <WeeklyPreview />,
        },
        {
          id: "ingredients",
          title: "What's in it",
          icon: <Wheat aria-hidden />,
          description: "Every loaf lists its flour, seeds and allergens, from our own recipe cards.",
          preview: <IngredientsPreview />,
        },
        {
          id: "collection",
          title: "Collect on Saturday",
          icon: <MapPin aria-hidden />,
          description: "Pick an hour and your bag waits at the shop with your name on it.",
          preview: <CollectionPreview />,
        },
      ]}
    />
  );
}
```

## API

### FeatureTabs

Feature tabs for a landing page: a list of features on one side and a large preview on the other. The open tab
shows its line and a thin progress bar, and the list moves on by itself until someone picks a tab. Pointing at it
or focusing inside holds the progress. The preview rises into the panel on a spring each time it changes.

`FeatureTabs(props: FeatureTabsProps)`. Defaults: `interval = 6000`, `autoPlay = true`, `paused = false`, `panelHeight = 380`, `"aria-label" = "Features"`, `className = ""`.

```ts
export interface FeatureTabsProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The features, in order. */
  items: FeatureTab[];
  /** The open tab's id, controlled. */
  value?: string;
  /** The tab open at first, when the component controls itself. Default the first. */
  defaultValue?: string;
  /** Called with the id of the tab that opens, by a pick or by auto play. */
  onValueChange?: (id: string) => void;
  /** Time each tab stays open before the next one, in ms. Default 6000. */
  interval?: number;
  /** Moves through the tabs on its own until someone picks one. Default true (never under reduced motion). */
  autoPlay?: boolean;
  /** Holds the current tab with no progress (the finished frame for previews). */
  paused?: boolean;
  /** Panel height in px, kept fixed so the tabs never jump. Default 380. */
  panelHeight?: number;
  /** An accessible name for the tab list. Default "Features". */
  "aria-label"?: string;
}
```

### Types

```ts
export interface FeatureTab {
  /** Unique among the tabs; the value `onValueChange` reports. */
  id: string;
  /** The tab's name. */
  title: string;
  /** One or two lines, shown under the title while the tab is open. */
  description?: ReactNode;
  /** A 20 px icon before the title. */
  icon?: ReactNode;
  /** What the panel shows for this tab: a screenshot, a small live UI, a video. */
  preview: ReactNode;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/feature-tabs. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/feature-tabs.tsx`.
