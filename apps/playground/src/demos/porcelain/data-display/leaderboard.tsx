"use client";

import { Leaderboard, type LeaderboardPeriod } from "@kiln/ui/porcelain";
import { useState } from "react";

const count = new Intl.NumberFormat("en-US");

// ─── Leaderboard: who brought the most seed back to the library ────────────────────────────────
const SAVERS = [
  { id: "wren", name: "Wren Adeyemi", meta: "Tomatoes · 9 varieties" },
  { id: "kalani", name: "Kalani Akana", meta: "Beans · 6 varieties" },
  { id: "ingrid", name: "Ingrid Solberg", meta: "Sunflowers · 3 varieties" },
  { id: "mirela", name: "Mirela Popescu", meta: "Beans · 4 varieties" },
  { id: "bastien", name: "Bastien Morel", meta: "Corn · 2 varieties" },
  { id: "ffion", name: "Ffion Pritchard", meta: "Cucumbers and peas · 5 varieties" },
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
