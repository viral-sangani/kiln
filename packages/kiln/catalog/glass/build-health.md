# Build health

Liquid Glass theme · Blocks · block · original Kiln work

How often CI goes green on the first try, as a week of daily columns against a target, with re-runs and median run time.

```tsx
import { BuildHealth } from "@kilnui/react/glass/blocks";
```

Search words: CI, pipeline, pass rate, flaky builds, build times, devops dashboard.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { BuildHealth } from "@kilnui/react/glass/blocks";

export default function BuildHealthExample() {
  return (
    <BuildHealth
      headingLevel={3}
      scope="main · last 7 days"
      target={0.9}
      days={[
        { label: "Thu", rate: 0.93, runs: 48 },
        { label: "Fri", rate: 0.88, runs: 52 },
        { label: "Sat", rate: 0.96, runs: 11 },
        { label: "Sun", rate: 1, runs: 6 },
        { label: "Mon", rate: 0.81, runs: 64 },
        { label: "Tue", rate: 0.86, runs: 58 },
        { label: "Wed", rate: 0.91, runs: 61 },
      ]}
      reruns={38}
      rerunsDelta={-12}
      medianSeconds={402}
      medianDelta={4.3}
    />
  );
}
```

## API

### BuildHealth

`BuildHealth(props: BuildHealthProps)`. Defaults: `title = "Build health"`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
export interface BuildHealthProps extends Omit<ComponentProps<"section">, "action" | "target" | "title">, PanelStateProps {
  /** Oldest first, usually seven. */
  days: BuildDay[];
  /** The goal for the first-try rate, 0 to 1. Drawn as a dashed line. */
  target: number;
  /** Runs started again by hand this week. */
  reruns: number;
  /** Change in re-runs against last week in percent. Fewer is better. */
  rerunsDelta?: number;
  /** Median run time this week, in seconds. */
  medianSeconds: number;
  /** Change in median run time against last week in percent. Shorter is better. */
  medianDelta?: number;
  /** The branch or pipeline, shown under the title, e.g. "main". */
  scope?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces the words the card writes itself, e.g. `{ reruns: "Wiederholungen" }`. */
  labels?: Partial<BuildHealthLabels>;
}
```

### Types

```ts
export interface BuildDay {
  /** Short day name, e.g. "Mon". */
  label: string;
  /** Share of runs that passed on the first try, 0 to 1. */
  rate: number;
  /** Runs that day. Weights the week's rate when given. */
  runs?: number;
}

/** Every word the card writes itself, for translation. */
export interface BuildHealthLabels {
  /** Under the week's rate: "green on the first try this week". */
  rateCaption: string;
  /** The badge when the week meets the target: "On target ({target})". */
  onTarget: string;
  /** The badge when it falls short: "{points} pts under {target}". */
  underTarget: string;
  /** Names the columns: "First-try green rate by day". */
  byDay: string;
  /** What screen readers hear for a column: "Mon: 92%, under target, 38 runs". `runs` is undefined when not given. */
  day: (day: string, rate: string, under: boolean, runs: number | undefined) => string;
  /** A column's tooltip: "{day}: {rate}". */
  dayTitle: string;
  /** The first figure underneath: "Re-runs". */
  reruns: string;
  /** The second figure underneath: "Median run time". */
  medianRunTime: string;
  /** After each figure's change: "vs last week". */
  versusLastWeek: string;
  /** Writes a run time: 402 → "6m 42s". */
  duration: (seconds: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/build-health. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/build-health.tsx`.
