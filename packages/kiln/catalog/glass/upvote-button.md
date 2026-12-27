# Upvote button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

One vote up for ranking a list, with its count, stacked or as a pill.

```tsx
import { UpvoteButton } from "@kilnui/react/glass";
```

Search words: vote button, upvote, like count, launch list, product hunt style, voting, score.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { UpvoteButton } from "@kilnui/react/glass";

const REQUESTS = [
  { id: "r1", name: "A dairy-free gratin", detail: "Asked by 3 readers this week", votes: 412 },
  { id: "r2", name: "Pressure-cooker dal", detail: "Most asked in Weeknights", votes: 287 },
  { id: "r3", name: "Sourdough without a scale", detail: "New", votes: 64 },
];

export default function UpvoteButtonDemo() {
  return (
    <section className="flex w-full max-w-sm flex-col gap-3">
      <h3 className="text-body font-medium text-ink">What should we test next?</h3>
      <ul className="flex flex-col gap-2">
        {REQUESTS.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-panel bg-panel p-3 shadow-resting">
            <div className="min-w-0 flex-1">
              <p className="text-body font-medium leading-5 text-ink">{r.name}</p>
              <p className="truncate text-caption text-ink-muted">{r.detail}</p>
            </div>
            <UpvoteButton count={r.votes} aria-label={`Vote for ${r.name}`} describeCount={(n) => `${n} votes`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
```

## API

### UpvoteButton

A vote toggle where the vote rises through the button: it fills with colour from the bottom, the arrow shoots out of
the top as a filled one rises in, a +1 floats away and the count rolls up. Taking the vote back drains the fill and
runs it all downward. With reduced motion the fill and arrow change in place.

`UpvoteButton(props: UpvoteButtonProps)`. Defaults: `defaultVoted = false`, `orientation = "vertical"`, `locale = "en-US"`, `formatCount = (n: number) => microActionsFormatCount(n, locale)`, `` describeCount = (n) => `${microActionsFormatCount(n, locale)} ${n === 1 ? "vote" : "votes"}` ``, `"aria-label" = "Upvote"`, `type = "button"`, `className = ""`.

```ts
export interface UpvoteButtonProps extends NativeButton {
  /** Whether the viewer has voted, for controlled use, e.g. `voted={idea.votedByMe}`. */
  voted?: boolean;
  /** Whether it starts voted when uncontrolled. */
  defaultVoted?: boolean;
  /** Called with the new state when the viewer votes or takes it back, e.g. `(voted) => vote(idea.id, voted)`. */
  onVotedChange?: (voted: boolean) => void;
  /** Votes from everyone else, e.g. 128. The viewer's own vote is added on top. */
  count: number;
  /** Vertical stacks the arrow over the count, as on a launch list; horizontal is a 36 px pill for a row. */
  orientation?: UpvoteButtonOrientation;
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Turns the count into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the count to screen readers as the button's description, e.g. `(n) => `${n} votes``. */
  describeCount?: (count: number) => string;
  /** The button's name, steady while aria-pressed says whether you voted, e.g. "Upvote Dark mode for reports". */
  "aria-label"?: string;
}
```

### Types

```ts
export type UpvoteButtonOrientation = "vertical" | "horizontal";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/upvote-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/upvote-button.tsx`.
