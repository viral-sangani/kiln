# Leaderboard

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

Ranks people by score for a chosen period, shows who moved, and keeps your own row in sight.

```tsx
import { Leaderboard } from "@kiln/ui/glass";
```

Search words: ranking, top performers, scoreboard, standings, sales leaderboard, gamification.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Leaderboard, type LeaderboardPeriod } from "@kiln/ui/glass";
import { useState } from "react";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ─── Leaderboard ────────────────────────────────────────────────────────────────────────────────
const REPS = [
  { id: "mara", name: "Mara Okafor", meta: "Enterprise · West" },
  { id: "tomas", name: "Tomas Lindqvist", meta: "Mid-market · North" },
  { id: "priya", name: "Priya Raman", meta: "Enterprise · East" },
  { id: "jonah", name: "Jonah Weiss", meta: "SMB · Central" },
  { id: "aiko", name: "Aiko Tanaka", meta: "Mid-market · West" },
  { id: "luis", name: "Luis Ferreira", meta: "SMB · South" },
  { id: "nadia", name: "Nadia Haddad", meta: "Enterprise · Central" },
  { id: "sam", name: "Sam Carter", meta: "Mid-market · East" },
  { id: "elif", name: "Elif Demir", meta: "SMB · North" },
];

type Scores = Record<string, number>;

/** A period of closed revenue; each rep's delta is worked out from their rank in the period before. */
function revenuePeriod(id: string, label: string, now: Scores, before: Scores): LeaderboardPeriod {
  const rank = (scores: Scores) => Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  const nowRank = rank(now);
  const beforeRank = rank(before);
  return {
    id,
    label,
    rows: REPS.map((rep) => ({ ...rep, score: now[rep.id], delta: beforeRank.indexOf(rep.id) - nowRank.indexOf(rep.id) })),
  };
}

const PERIODS: LeaderboardPeriod[] = [
  revenuePeriod(
    "week",
    "Week",
    { mara: 48200, tomas: 41750, priya: 39900, jonah: 27300, aiko: 25650, luis: 19800, nadia: 18400, sam: 15200, elif: 12950 },
    { mara: 39100, tomas: 44300, priya: 31250, jonah: 22800, aiko: 28400, luis: 16700, nadia: 23900, sam: 17600, elif: 9800 },
  ),
  revenuePeriod(
    "month",
    "Month",
    { mara: 182400, tomas: 171900, priya: 196300, jonah: 118200, aiko: 124750, luis: 87300, nadia: 143600, sam: 131050, elif: 64200 },
    { mara: 171300, tomas: 158900, priya: 160200, jonah: 121700, aiko: 118300, luis: 79900, nadia: 149800, sam: 102400, elif: 70100 },
  ),
  revenuePeriod(
    "quarter",
    "Quarter",
    { mara: 512800, tomas: 498300, priya: 541700, jonah: 356900, aiko: 377200, luis: 268400, nadia: 433100, sam: 501200, elif: 201500 },
    { mara: 488900, tomas: 463000, priya: 470400, jonah: 372500, aiko: 365800, luis: 251900, nadia: 401700, sam: 352100, elif: 214300 },
  ),
];

export default function LeaderboardDemo() {
  const [period, setPeriod] = useState("week");
  const current = PERIODS.find((p) => p.id === period) ?? PERIODS[0];
  const total = current.rows.reduce((sum, row) => sum + row.score, 0);
  return (
    <Leaderboard
      title="Top reps"
      description={`Closed revenue · team total ${usd0.format(total)}`}
      periods={PERIODS}
      period={period}
      onPeriodChange={setPeriod}
      you="sam"
      format={(v) => usd0.format(v)}
    />
  );
}
```

## API

### Leaderboard

`Leaderboard(props: LeaderboardProps)`. Defaults: `format = (v) => Math.round(v).toLocaleString("en-US")`, `maxHeight = 336`, `className = ""`.

```ts
export interface LeaderboardProps {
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
  /** Formats the scores (default 1,284). */
  format?: (value: number) => string;
  /** Read after each score by screen readers, e.g. "deals". */
  scoreLabel?: string;
  /** The list scrolls past this height in px (default 336, about seven rows). */
  maxHeight?: number;
  className?: string;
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/leaderboard.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/leaderboard` in the playground.
