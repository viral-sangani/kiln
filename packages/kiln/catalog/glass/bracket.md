# Bracket

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A knockout tournament as columns of match cards you page through, or as a wheel around the final.

```tsx
import { Bracket } from "@kilnui/react/glass";
```

Search words: tournament bracket, knockout bracket, playoff bracket, elimination tree, cup draw, radial bracket.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Bracket, SegmentedControl, type BracketMatch, type BracketRound } from "@kilnui/react/glass";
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
```

## API

### Bracket

A knockout tournament: columns of match cards joined round by round, or the same draw as a wheel around the final.

`Bracket(props: BracketProps)`. Defaults: `layout = "rounds"`, `defaultRound = 0`, `thirdPlaceLabel = "Third place play-off"`, `locale = "en-US"`, `className = ""`.

```ts
export interface BracketProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /**
   * The whole draw, widest round first. Each round holds half the matches of the one before (16, 8, 4, 2, 1), and
   * `rounds[r].matches[k]` is fed by matches `2k` and `2k + 1` of the round before it.
   */
  rounds: BracketRound[];
  /** "rounds" draws columns of match cards you page through; "radial" draws the draw as a wheel around the final (default "rounds"). */
  layout?: "rounds" | "radial";
  /** The first round shown, by index (controlled): the leftmost column, or the wheel's rim. */
  round?: number;
  /** The first round shown at first, by index (uncontrolled; default 0). */
  defaultRound?: number;
  /** Called with the new first round when someone pages through the rounds. */
  onRoundChange?: (round: number) => void;
  /** The third-place play-off, drawn under the bracket (rounds layout only). */
  thirdPlace?: BracketMatch;
  /** The heading over `thirdPlace` (default "Third place play-off"). */
  thirdPlaceLabel?: string;
  /** Names the bracket for screen readers, e.g. "Spring cup, knockout stage". Defaults to the title. */
  label?: string;
  /** Heading above the bracket, e.g. "Spring cup". */
  title?: string;
  /** Line under the title, e.g. "Knockout stage · 16 teams". */
  description?: string;
  /** Every word the bracket writes itself, e.g. `{ tbd: "À définir", previousRound: "Tour précédent" }`. */
  labels?: Partial<BracketLabels>;
  /** The language lists of round names are joined in, e.g. "fr-FR" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface BracketTeam {
  /** The team's or player's name, e.g. "Harbour City". */
  name: string;
  /** A square image URL for its crest or photo, e.g. "/crests/harbour-city.svg". Without one it shows its initial. */
  logo?: string;
}

export interface BracketSide {
  /** The team on this side, or null while the slot is still to be decided. */
  team: BracketTeam | null;
  /** Goals or points, e.g. 2. Leave it out or null for a match not played yet. */
  score?: number | null;
  /** The shootout score, shown after the score as 1 (4), e.g. 4. */
  penalties?: number | null;
}

export interface BracketMatch {
  /** A unique key for the match, e.g. "qf-2". */
  id: string;
  /** The side on the card's top row. Fed by match `2k` of the round before. */
  home: BracketSide;
  /** The side on the card's bottom row. Fed by match `2k + 1` of the round before. */
  away: BracketSide;
  /** The side that went through; the other dims. Unset while undecided. */
  winner?: "home" | "away";
  /** The day, already formatted, e.g. "Sat, 11 Jul". */
  date?: string;
  /** The time, already formatted, shown after the date, e.g. "19:45". */
  time?: string;
  /** "finished" or "upcoming". Leave it out and a match with a winner counts as finished. */
  status?: "finished" | "upcoming";
  /** Replaces the derived result chip ("FT", "FT (P)"), e.g. "AET", "Bo5" or "Walkover". */
  badge?: string;
}

export interface BracketRound {
  /** The round's name, over its column and in spoken labels, e.g. "Quarter-finals". */
  name: string;
  /** Its matches, top to bottom: half as many as the round before. */
  matches: BracketMatch[];
}

/** What a match is as screen readers hear it, for `BracketLabels.match`. */
export interface BracketMatchWords {
  /** The round's name, e.g. "Quarter-finals". */
  round: string;
  /** The home side with its score, from `labels.score` or `labels.scoreWithPenalties`. */
  home: string;
  /** The away side with its score. */
  away: string;
  /** True once the match is played. */
  finished: boolean;
  /** The day and time of a match not played yet, e.g. "Sat, 11 Jul, 19:45". */
  when?: string;
  /** The name of the side that went through. */
  winner?: string;
}

/** Every word Bracket writes itself. `{name}` slots are filled in. */
export interface BracketLabels {
  /** "Tournament bracket": the bracket's name when it has no `label` or `title`. */
  bracket: string;
  /** "No matches yet": shown when there are no rounds. */
  noMatches: string;
  /** "TBD": a slot still to be decided, on a card or in the wheel's caption. */
  tbd: string;
  /** "To be decided": the same slot, as screen readers hear it. */
  toBeDecided: string;
  /** "FT": the chip on a finished match. */
  fullTime: string;
  /** "FT (P)": the chip on a match decided on penalties. */
  fullTimePenalties: string;
  /** "{team} {score}": a side with its score, spoken. */
  score: string;
  /** "{team} {score} ({penalties} on penalties)": a side with its score and shootout score, spoken. */
  scoreWithPenalties: string;
  /** A whole match, spoken: "Final: Roma 2 and San Marzano 1, Roma won" or "Final: Roma versus San Marzano, Sat, 11 Jul". */
  match: (match: BracketMatchWords) => string;
  /** "Previous round" */
  previousRound: string;
  /** "Next round" */
  nextRound: string;
  /** "Showing {rounds}": announced after paging; `{rounds}` is the list of round names shown. */
  showing: string;
  /** "{name}, won by {team}": the wheel's name once there is a champion. */
  wonBy: string;
  /** "{name}: matches": the wheel's group of marks. */
  matches: string;
  /** "{team}, {round}": a mark on the wheel's rim. */
  entrant: string;
  /** "{round} · {home} v {away}": the wheel's caption for a match not played yet. */
  shortMatch: string;
  /** "{round} · {home} v {away} · {homeScore}–{awayScore}": the wheel's caption for a played match. */
  shortMatchScore: string;
  /** "{round} · {home} v {away} · {homeScore}–{awayScore} ({homePenalties}–{awayPenalties} pens)": decided on penalties. */
  shortMatchPenalties: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/bracket. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/bracket.tsx`.
