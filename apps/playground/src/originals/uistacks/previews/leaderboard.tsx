/* The same scene as Kiln's leaderboard demo, built from the UI Stacks original. */
import { Leaderboard, type LeaderboardPeriod } from "../components/data-display/leaderboard";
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
