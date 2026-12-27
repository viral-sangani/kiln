# Leaderboard

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

Ranks people by score for a chosen period, shows who moved, and keeps your own row in sight.

```tsx
import { Leaderboard } from "@kilnui/react/glass";
```

Search words: ranking, top performers, scoreboard, standings, sales leaderboard, gamification.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Leaderboard, type LeaderboardPeriod } from "@kilnui/react/glass";
import { useState } from "react";

const count = new Intl.NumberFormat("en-US");

// ─── Leaderboard: who brought the most seed back to the library ────────────────────────────────
const SAVERS = [
  { id: "wren", name: "Wren Adeyemi", meta: "Tomatoes · 9 varieties" },
  { id: "kalani", name: "Kalani Akana", meta: "Beans · 6 varieties" },
  { id: "ingrid", name: "Ingrid Solberg", meta: "Sunflowers · 3 varieties" },
  { id: "mirela", name: "Mirela Popescu", meta: "Beans · 4 varieties" },
  { id: "bastien", name: "Bastien Morel", meta: "Corn · 2 varieties" },
  { id: "ffion", name: "Ffion Pritchard", meta: "Cucumbers · 5 varieties" },
  { id: "yusuf", name: "Yusuf Demir", meta: "Peppers · 4 varieties" },
  { id: "tamsin", name: "Tamsin Okoro", meta: "Kale and squash · 3 varieties" },
  { id: "pedro", name: "Pedro Alcântara", meta: "Tomatoes · 2 varieties" },
];

type Scores = Record<string, number>;

/** A period of packets returned; each saver's delta is worked out from their rank in the period before. */
function returnsPeriod(id: string, label: string, now: Scores, before: Scores): LeaderboardPeriod {
  const rank = (scores: Scores) => Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  const nowRank = rank(now);
  const beforeRank = rank(before);
  return {
    id,
    label,
    rows: SAVERS.map((saver) => ({ ...saver, score: now[saver.id], delta: beforeRank.indexOf(saver.id) - nowRank.indexOf(saver.id) })),
  };
}

const PERIODS: LeaderboardPeriod[] = [
  returnsPeriod(
    "october",
    "October",
    { wren: 46, kalani: 41, ingrid: 38, mirela: 27, bastien: 22, ffion: 19, yusuf: 14, tamsin: 12, pedro: 9 },
    { wren: 31, kalani: 44, ingrid: 18, mirela: 21, bastien: 26, ffion: 12, yusuf: 17, tamsin: 6, pedro: 11 },
  ),
  returnsPeriod(
    "season",
    "Season",
    { wren: 128, kalani: 137, ingrid: 96, mirela: 81, bastien: 64, ffion: 72, yusuf: 49, tamsin: 41, pedro: 33 },
    { wren: 112, kalani: 104, ingrid: 88, mirela: 63, bastien: 70, ffion: 51, yusuf: 52, tamsin: 22, pedro: 36 },
  ),
  returnsPeriod(
    "all-time",
    "All time",
    { wren: 412, kalani: 388, ingrid: 251, mirela: 196, bastien: 230, ffion: 174, yusuf: 158, tamsin: 63, pedro: 141 },
    { wren: 284, kalani: 251, ingrid: 155, mirela: 115, bastien: 166, ffion: 102, yusuf: 109, tamsin: 22, pedro: 108 },
  ),
];

export default function LeaderboardDemo() {
  const [period, setPeriod] = useState("october");
  const current = PERIODS.find((p) => p.id === period) ?? PERIODS[0];
  const total = current.rows.reduce((sum, row) => sum + row.score, 0);
  return (
    <Leaderboard
      title="Seed savers"
      description={`Packets returned to the library · ${count.format(total)} in all`}
      periods={PERIODS}
      period={period}
      onPeriodChange={setPeriod}
      you="tamsin"
      format={(v) => count.format(v)}
    />
  );
}
```

## API

### Leaderboard

`Leaderboard(props: LeaderboardProps)`. Defaults: `locale = "en-US"`, `maxHeight = 336`, `className = ""`.

```ts
export interface LeaderboardProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One or more periods; with more than one a segmented control switches them and the rows re-order. */
  periods: LeaderboardPeriod[];
  period?: string;
  defaultPeriod?: string;
  onPeriodChange?: (id: string) => void;
  /** Your row's id: it gets a "You" pill and stays pinned to the edge while it is scrolled out of view. */
  you?: string;
  /** Card title, e.g. "Top reps". */
  title?: string;
  /** Under the title, e.g. "Deals closed · this quarter". */
  description?: string;
  /** Formats the scores (default `locale`'s grouping, e.g. 1,284). */
  format?: (value: number) => string;
  /** BCP 47 locale for the scores and ranks, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<LeaderboardLabels>;
  /** Read after each score by screen readers, e.g. "deals". */
  scoreLabel?: string;
  /** The list scrolls past this height in px (default 336, about seven rows). */
  maxHeight?: number;
}
```

### Also exported

```ts
const leaderboardLabels: LeaderboardLabels = {
  title: "Leaderboard",
  you: "You",
  rank: "Rank {rank}",
  up: "up {count}",
  down: "down {count}",
  same: "no change",
  leads: "{period}: {name} leads with {score}.",
  yourRank: "Your rank: {rank}.",
  jumpToYou: "Your rank: {rank}. Scroll to your row.",
  period: "Period",
}
```

### Types

```ts
export interface LeaderboardRow {
  id: string;
  name: string;
  /** Photo URL; without one the first letter shows. */
  avatar?: string;
  /** Under the name, e.g. "Enterprise · West". */
  meta?: string;
  score: number;
  /** Places moved since the last period: 2 is up two, -1 down one, 0 the same. Left out, no arrow. */
  delta?: number;
}

export interface LeaderboardPeriod {
  id: string;
  /** Segmented control text, e.g. "Week". */
  label: string;
  /** In any order; ranked by score, high to low. */
  rows: LeaderboardRow[];
}

/** Every string the leaderboard writes itself. `{rank}`, `{name}` and the rest are filled in. */
export interface LeaderboardLabels {
  /** "Leaderboard": the card's name when it has no title. */
  title: string;
  /** "You": the pill on your row. */
  you: string;
  /** "Rank {rank}" */
  rank: string;
  /** "up {count}": a row that climbed. */
  up: string;
  /** "down {count}": a row that fell. */
  down: string;
  /** "no change" */
  same: string;
  /** "{period}: {name} leads with {score}.": announced when the period changes. */
  leads: string;
  /** "Your rank: {rank}.": announced after `leads`. */
  yourRank: string;
  /** "Your rank: {rank}. Scroll to your row.": the pinned row's button. */
  jumpToYou: string;
  /** "Period": the period switch. */
  period: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/leaderboard. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/leaderboard.tsx`.
