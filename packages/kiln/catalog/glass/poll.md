# Poll

Liquid Glass theme · Choice · component · ported from beUI (MIT)

A question with options to vote on that turns into result bars with percentages once you vote.

```tsx
import { Poll } from "@kilnui/react/glass";
```

Search words: vote, survey, poll results, quick poll, voting, twitter poll, social.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Poll, type PollOption } from "@kilnui/react/glass";
import { useState } from "react";

// ─── Poll ───────────────────────────────────────────────────────────────────────────────────────
const OFFSITE_OPTIONS: PollOption[] = [
  { id: "lisbon", label: "Lisbon", votes: 18 },
  { id: "kyoto", label: "Kyoto", votes: 11 },
  { id: "oaxaca", label: "Oaxaca", votes: 7 },
  { id: "tromso", label: "Tromsø", votes: 4 },
];

export default function PollDemo() {
  const [vote, setVote] = useState<string | null>(null);
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <Poll question="Where should the spring offsite be?" caption="Closes Friday" options={OFFSITE_OPTIONS} value={vote} onValueChange={setVote} />
    </div>
  );
}
```

## API

### Poll

A poll answered with one tap. Your pick's ring fills and draws a check, your bar fills first and the rest follow in a
wave, each share slides in and counts up, and the total ticks over. Picking another choice moves every bar at once.

`Poll(props: PollProps)`. Defaults: `defaultValue = null`, `closed = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface PollProps extends Omit<ComponentProps<"fieldset">, "defaultValue" | "onChange" | "children"> {
  /** The choices, in order. */
  options: PollOption[];
  /** The viewer's vote, or null before they vote, for controlled use. */
  value?: string | null;
  /** The starting vote when uncontrolled, e.g. null. */
  defaultValue?: string | null;
  /** Called with the option id when the viewer votes or moves their vote, e.g. `(id) => vote(poll.id, id)`. */
  onValueChange?: (value: string) => void;
  /** The question, shown above the choices and naming the group, e.g. "What should we build next?". */
  question?: ReactNode;
  /** A line after the vote total, e.g. "Closes in 2 days". */
  caption?: ReactNode;
  /** Results only: the choices can't be picked, and every share shows, e.g. once the poll has ended. */
  closed?: boolean;
  /** Turns the total into words, e.g. `(n) => `${n} responses``. Default: "1,284 votes". */
  formatTotal?: (total: number) => string;
  /** Names the group when there is no `question`, e.g. "Feature poll". */
  "aria-label"?: string;
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** The words it writes itself, to translate them, e.g. `{ voted: "Deine Stimme: {option}" }`. */
  labels?: Partial<PollLabels>;
}
```

### Types

```ts
export interface PollOption {
  /** Unique key, passed to `onValueChange` on a vote, e.g. "dark-mode". */
  id: string;
  /** The choice's text, e.g. "Dark mode for reports". */
  label: string;
  /** Votes before the viewer's, e.g. 128. Their vote adds one to this option's share. */
  votes: number;
}

/** Every word Poll writes itself. `{percent}` comes written in `locale`, e.g. "42%". */
export interface PollLabels {
  /** Names the group when there is no `question` or `aria-label`: "Poll". */
  poll: string;
  /** The total under the choices, without `formatTotal`; gets the count and how it is written: "1,284 votes". */
  votes: (count: number, countText: string) => string;
  /** Names a choice once the shares show: "{option}, {percent}". */
  share: string;
  /** Names the viewer's choice in a closed poll: "{option}, {percent}, your vote". */
  yourShare: string;
  /** Announced when the viewer votes: "You voted for {option}". */
  voted: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/poll. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/poll.tsx`.
