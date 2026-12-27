# Reactions

Liquid Glass theme · Feedback · component · ported from Arc (MIT)

A row of reaction pills with counts under a post or comment, plus a button that opens a picker to add one.

```tsx
import { Reactions, reactionsLabels } from "@kiln/ui/glass";
```

Search words: emoji reactions, reaction bar, slack reactions, github reactions, likes, react to message, social.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Reactions, type ReactionsEntry } from "@kiln/ui/glass";
import { useState } from "react";

const START: ReactionsEntry[] = [
  { id: "party", count: 12, reacted: false },
  { id: "love", count: 5, reacted: true },
  { id: "fire", count: 3, reacted: false },
];

export default function ReactionsDemo() {
  const [reactions, setReactions] = useState(START);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Hot cross buns are back</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">From Wednesday until Easter Monday, with our own mixed peel. Order by Friday for Saturday.</p>
      </div>
      <Reactions value={reactions} onValueChange={setReactions} aria-label="Reactions to Hot cross buns are back" />
    </article>
  );
}
```

## API

### Reactions

A reaction bar for comments, posts and release notes, as in Slack or GitHub. Each pill shows one reaction and how many
people chose it, the viewer's own in the accent; pressing a pill adds or takes back the viewer's reaction, and the add
button opens a tray of every reaction. New pills pop in, counts roll, and the bar's height follows when it wraps.

`Reactions(props: ReactionsProps)`. Defaults: `options = REACTION_PICKER_OPTIONS`, `defaultValue = []`, `size = "md"`, `side = "top"`, `locale = "en-US"`, `className = ""`.

```ts
export interface ReactionsProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** Every reaction the picker offers, in order, e.g. `[{ id: "ship", label: "Ship it", icon: "🚀" }]`. Defaults to
   *  Reaction picker's like, love, haha, fire and party. */
  options?: ReactionPickerOption[];
  /** The reactions so far, for controlled use. Pills keep this order. */
  value?: ReactionsEntry[];
  /** The starting reactions when uncontrolled, e.g. `[{ id: "love", count: 3, reacted: true }]`. */
  defaultValue?: ReactionsEntry[];
  /** Called with the next list and the change that made it, e.g. `(next, { id, reacted }) => save(id, reacted)`. */
  onValueChange?: (next: ReactionsEntry[], change: ReactionsChange) => void;
  /** 28 px pills for dense rows such as comments, or 32 px. */
  size?: ReactionsSize;
  /** Where the picker opens; it flips when there is no room. */
  side?: "top" | "bottom";
  /** Names the bar, e.g. "Reactions to the rye loaf". Default `labels.group`. */
  "aria-label"?: string;
  /** Formats the counts, e.g. "de-DE" for 1.284 (default "en-US"). */
  locale?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<ReactionsLabels>;
}
```

### Also exported

```ts
/** Every word the bar reads out. `{reaction}` and `{count}` are filled in. */
const reactionsLabels // 10 keys
```

### Types

```ts
/** One reaction under a post: which option, how many people chose it, and whether the viewer is one of them. */
export interface ReactionsEntry {
  /** The option's id, e.g. "love". */
  id: string;
  /** Everyone who chose it, the viewer included, e.g. 3. A count of 0 leaves the bar. */
  count: number;
  /** The viewer chose it: the pill is pressed and takes the accent. */
  reacted: boolean;
}

/** What one press changed: the reaction and whether the viewer now has it. */
export interface ReactionsChange {
  id: string;
  reacted: boolean;
}

export type ReactionsSize = "sm" | "md";

export type ReactionsLabels = typeof reactionsLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/reactions. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/reactions.tsx`.
