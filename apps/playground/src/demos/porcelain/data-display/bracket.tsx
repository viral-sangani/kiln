"use client";

import { Bracket, type BracketMatch, type BracketRound } from "@kiln/ui/porcelain";
import { SegmentedControl } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Bracket: a 16-team club cup, every result in. */
const team = (name: string) => ({ team: { name } });

const played = (id: string, date: string, home: string, hs: number, away: string, as: number, extra: Partial<BracketMatch> = {}): BracketMatch => ({
  id,
  date,
  time: "19:45",
  home: { ...team(home), score: hs },
  away: { ...team(away), score: as },
  winner: hs > as ? "home" : "away",
  ...extra,
});

const CUP_ROUNDS: BracketRound[] = [
  {
    name: "Round of 16",
    matches: [
      played("r16-1", "Sat, 14 Nov", "Harbour City", 2, "Fernvale", 0),
      played("r16-2", "Sat, 14 Nov", "Kestrel Bay", 1, "Oakhaven", 3),
      played("r16-3", "Sun, 15 Nov", "Northgate", 2, "Millbrook", 1),
      played("r16-4", "Sun, 15 Nov", "Saltmarsh", 0, "Copper Hill", 1),
      played("r16-5", "Sat, 14 Nov", "Riverside Rovers", 4, "Westmere", 2),
      played("r16-6", "Sat, 14 Nov", "Ashford United", 1, "Lakeshore", 1, {
        home: { ...team("Ashford United"), score: 1, penalties: 5 },
        away: { ...team("Lakeshore"), score: 1, penalties: 4 },
        winner: "home",
      }),
      played("r16-7", "Sun, 15 Nov", "Granite Falls", 0, "Brightwell", 2),
      played("r16-8", "Sun, 15 Nov", "Pinecrest", 3, "Eastwater", 1),
    ],
  },
  {
    name: "Quarter-finals",
    matches: [
      played("qf-1", "Sat, 28 Nov", "Harbour City", 2, "Oakhaven", 1),
      played("qf-2", "Sat, 28 Nov", "Northgate", 0, "Copper Hill", 2),
      played("qf-3", "Sun, 29 Nov", "Riverside Rovers", 1, "Ashford United", 2, { badge: "AET" }),
      played("qf-4", "Sun, 29 Nov", "Brightwell", 2, "Pinecrest", 2, {
        home: { ...team("Brightwell"), score: 2, penalties: 3 },
        away: { ...team("Pinecrest"), score: 2, penalties: 4 },
        winner: "away",
      }),
    ],
  },
  {
    name: "Semi-finals",
    matches: [played("sf-1", "Sat, 5 Dec", "Harbour City", 3, "Copper Hill", 1), played("sf-2", "Sun, 6 Dec", "Ashford United", 1, "Pinecrest", 0)],
  },
  { name: "Final", matches: [played("final", "Sat, 12 Dec", "Harbour City", 2, "Ashford United", 1)] },
];

const CUP_THIRD = played("third", "Fri, 11 Dec", "Copper Hill", 1, "Pinecrest", 2);

export default function WinterCup() {
  const [layout, setLayout] = useState("rounds");
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">Winter cup</p>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">Knockout stage · 16 clubs · won by Harbour City</p>
        </div>
        <SegmentedControl
          aria-label="Bracket layout"
          size="sm"
          options={[
            { value: "rounds", label: "Rounds" },
            { value: "radial", label: "Radial" },
          ]}
          value={layout}
          onValueChange={setLayout}
        />
      </div>
      <Bracket
        label="Winter cup, knockout stage"
        rounds={CUP_ROUNDS}
        layout={layout as "rounds" | "radial"}
        thirdPlace={CUP_THIRD}
        className="rounded-nested bg-inset p-3"
      />
    </div>
  );
}
