# Follow button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A follow toggle that confirms with a check, reads Following, and offers Unfollow on hover.

```tsx
import { FollowButton } from "@kiln/ui/glass";
```

Search words: subscribe button, follow toggle, connect, add friend, unfollow, social profile.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Avatar, FollowButton } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Follow button ──────────────────────────────────────────────────────────────────────────────
const PEOPLE = [
  { id: "p1", name: "Maya Okafor", role: "Design lead at Fernway" },
  { id: "p2", name: "Tomás Reyes", role: "Writes about pricing" },
];

export default function FollowButtonDemo() {
  const [following, setFollowing] = useState<Record<string, boolean>>({ p2: true });
  return (
    <ul className="flex w-full max-w-sm flex-col gap-3">
      {PEOPLE.map((person) => (
        <li key={person.id} className="flex items-center gap-3">
          <Avatar name={person.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium leading-5 text-ink">{person.name}</p>
            <p className="truncate text-caption text-ink-muted">{person.role}</p>
          </div>
          <FollowButton
            size="sm"
            aria-label={`Follow ${person.name}`}
            following={following[person.id] ?? false}
            onFollowingChange={(next) => setFollowing((current) => ({ ...current, [person.id]: next }))}
          />
        </li>
      ))}
    </ul>
  );
}
```

## API

### FollowButton

A follow toggle told in three beats: the label folds away and the pill closes into a circle with a spinner, the
spinner gives way to a check that draws itself, then the circle opens into an outlined Following pill. Where the
pointer can hover, resting on Following turns it into Unfollow.

`FollowButton(props: FollowButtonProps)`. Defaults: `defaultFollowing = false`, `label = "Follow"`, `followingLabel = "Following"`, `unfollowLabel = "Unfollow"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface FollowButtonProps extends NativeButton {
  /** Whether the viewer follows, for controlled use, e.g. `following={author.followedByMe}`. */
  following?: boolean;
  /** Whether it starts following when uncontrolled. */
  defaultFollowing?: boolean;
  /** Called with the new state on every press, e.g. `(following) => follow(author.id, following)`. */
  onFollowingChange?: (following: boolean) => void;
  /** The word before following, and the button's name unless `aria-label` says more, e.g. "Subscribe". */
  label?: string;
  /** The word while following, e.g. "Subscribed". */
  followingLabel?: string;
  /** The word shown while a pointer rests on it when following, e.g. "Unsubscribe". */
  unfollowLabel?: string;
  /** 32, 36 or 40 px tall; while it confirms, the pill closes into a circle of that size. */
  size?: FollowButtonSize;
  /** The button's name, steady while aria-pressed says whether you follow, e.g. "Follow Dana Ito". */
  "aria-label"?: string;
}
```

### Types

```ts
export type FollowButtonSize = "sm" | "md" | "lg";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/follow-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/follow-button` in the playground.
