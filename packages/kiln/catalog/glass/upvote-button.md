# Upvote button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A vote toggle with a count, stacked for launch lists or as a pill, that floats a +1 when pressed.

```tsx
import { UpvoteButton } from "@kiln/ui/glass";
```

Search words: vote button, upvote, like count, launch list, product hunt style, voting, score.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { UpvoteButton } from "@kiln/ui/glass";

// ─── Upvote button ──────────────────────────────────────────────────────────────────────────────
const LAUNCHES = [
  { id: "l1", name: "Tidewater", tagline: "Shared inboxes for small support teams", votes: 412 },
  { id: "l2", name: "Quillpad", tagline: "A notes app that drafts your standup", votes: 287 },
];

export default function UpvoteButtonDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {LAUNCHES.map((launch) => (
          <li key={launch.id} className="flex items-center gap-3 rounded-panel bg-panel p-3 shadow-resting">
            <div className="min-w-0 flex-1">
              <p className="text-body font-medium leading-5 text-ink">{launch.name}</p>
              <p className="truncate text-caption text-ink-muted">{launch.tagline}</p>
            </div>
            <UpvoteButton count={launch.votes} aria-label={`Upvote ${launch.name}`} describeCount={(n) => `${n} votes`} />
          </li>
        ))}
      </ul>
      <UpvoteButton orientation="horizontal" count={18} defaultVoted aria-label="Upvote comment" className="self-start" />
    </div>
  );
}
```

## API

### UpvoteButton

A vote toggle where the vote rises through the button: it fills with colour from the bottom, the arrow shoots out of
the top as a filled one rises in, a +1 floats away and the count rolls up. Taking the vote back drains the fill and
runs it all downward. With reduced motion the fill and arrow change in place.

`UpvoteButton(props: UpvoteButtonProps)`. Defaults: `defaultVoted = false`, `orientation = "vertical"`, `formatCount = microActionsFormatCount`, `` describeCount = (n) => `${microActionsFormatCount(n)} ${n === 1 ? "vote" : "votes"}` ``, `"aria-label" = "Upvote"`, `type = "button"`, `className = ""`.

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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/upvote-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/upvote-button` in the playground.
