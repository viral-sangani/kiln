# Feature tabs

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

A list of features beside a large preview that moves on by itself until someone picks a tab.

```tsx
import { FeatureTabs } from "@kiln/ui/glass";
```

Search words: features section, product tour, feature showcase, tabs with preview, landing page.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { FeatureTabs } from "@kiln/ui/glass";
import { ChartColumn, Keyboard, Palette } from "lucide-react";

// ─── Feature tabs ───────────────────────────────────────────────────────────────────────────────
const SWATCHES = [
  { name: "Panel", fill: "bg-panel" },
  { name: "Inset", fill: "bg-inset" },
  { name: "Tint", fill: "bg-tint" },
  { name: "Signal", fill: "bg-signal" },
  { name: "Viz 2", fill: "bg-viz-2" },
  { name: "Viz 3", fill: "bg-viz-3" },
];

function TokensPreview() {
  return (
    <ul aria-label="Colour tokens" className="grid w-full max-w-[320px] grid-cols-3 gap-3">
      {SWATCHES.map((s) => (
        <li key={s.name} className="flex flex-col gap-1.5">
          <span aria-hidden className={`h-12 rounded-control shadow-resting ${s.fill}`} />
          <span className="text-caption leading-4 text-ink-muted">{s.name}</span>
        </li>
      ))}
    </ul>
  );
}

const SIGNUPS = [
  { month: "Jun", value: 380 },
  { month: "Jul", value: 520 },
  { month: "Aug", value: 460 },
  { month: "Sep", value: 640 },
  { month: "Oct", value: 710 },
  { month: "Nov", value: 880 },
];

function ChartPreview() {
  return (
    <figure className="w-full max-w-[320px] rounded-control bg-panel p-4 shadow-resting">
      <figcaption className="text-label leading-5 text-ink-muted">Signups per month</figcaption>
      <div role="img" aria-label="Signups grew from 380 in June to 880 in November, dipping once in August." className="mt-3 flex h-24 items-end gap-2">
        {SIGNUPS.map((s) => (
          <span key={s.month} className="flex-1 rounded-mini bg-viz-1" style={{ height: `${(s.value / 900) * 100}%` }} />
        ))}
      </div>
      <div aria-hidden className="mt-2 flex gap-2">
        {SIGNUPS.map((s) => (
          <span key={s.month} className="flex-1 text-center text-caption leading-4 text-ink-faint">
            {s.month}
          </span>
        ))}
      </div>
    </figure>
  );
}

function KeyboardPreview() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div aria-hidden className="flex gap-2">
        {["Tab", "←", "→", "Esc"].map((key) => (
          <kbd key={key} className="grid h-10 min-w-10 place-items-center rounded-key bg-panel px-3 font-sans text-label text-ink shadow-button">
            {key}
          </kbd>
        ))}
      </div>
      <p className="max-w-[260px] text-center text-body leading-5 text-ink-muted">Tab in, arrow between items, Esc to close. Every control works from the keyboard.</p>
    </div>
  );
}

export default function FeatureTabsExample() {
  return (
    <FeatureTabs
      aria-label="Kiln features"
      panelHeight={260}
      items={[
        {
          id: "tokens",
          title: "Design tokens",
          icon: <Palette aria-hidden />,
          description: "One set of colour, radius and type tokens styles every component.",
          preview: <TokensPreview />,
        },
        {
          id: "charts",
          title: "Charts",
          icon: <ChartColumn aria-hidden />,
          description: "Bars, donuts and rings that use your data colours and animate in once.",
          preview: <ChartPreview />,
        },
        {
          id: "keyboard",
          title: "Keyboard first",
          icon: <Keyboard aria-hidden />,
          description: "Arrow keys, Home, End and Esc work the way people expect.",
          preview: <KeyboardPreview />,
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
export interface FeatureTabsProps {
  items: FeatureTab[];
  /** The open tab's id, controlled. */
  value?: string;
  defaultValue?: string;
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
  className?: string;
}
```

### Types

```ts
export interface FeatureTab {
  id: string;
  title: string;
  /** One or two lines, shown under the title while the tab is open. */
  description?: ReactNode;
  /** A 20 px icon before the title. */
  icon?: ReactNode;
  /** What the panel shows for this tab: a screenshot, a small live UI, a video. */
  preview: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/feature-tabs.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/feature-tabs` in the playground.
