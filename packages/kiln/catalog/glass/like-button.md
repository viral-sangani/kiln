# Like button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A heart that says you like something: on or off, one per person, with an optional count.

```tsx
import { LikeButton } from "@kilnui/react/glass";
```

Search words: heart button, favorite, favourite, reaction, like toggle, love button, social action.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { LikeButton } from "@kilnui/react/glass";
import { useState } from "react";

export default function LikeButtonDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-label font-medium text-ink">Rafael Costa</p>
      <p className="text-body leading-5 text-ink">Doubled the garlic and used smoked paprika. My kids asked for it again the next night.</p>
      <div className="flex items-center justify-between">
        <span className="text-caption text-ink-muted">{liked ? "You and 41 others found this useful" : "41 people found this useful"}</span>
        {/* `count` is everyone else's likes; the viewer's own is added on top. */}
        <LikeButton liked={liked} onLikedChange={setLiked} count={41} describeCount={(n) => `${n} likes`} aria-label="Like Rafael’s review" />
      </div>
    </div>
  );
}
```

## API

### LikeButton

A heart toggle with an optional count. Liking dips the heart, blooms its fill out from the centre and throws a ring
of sparks while the count rolls up; unliking drains the fill back to the centre. With reduced motion the heart
simply fills.

`LikeButton(props: LikeButtonProps)`. Defaults: `defaultLiked = false`, `locale = "en-US"`, `formatCount = (n: number) => microActionsFormatCount(n, locale)`, `` describeCount = (n) => `${microActionsFormatCount(n, locale)} ${n === 1 ? "like" : "likes"}` ``, `variant = "ghost"`, `size = "md"`, `"aria-label" = "Like"`, `type = "button"`, `className = ""`.

```ts
export interface LikeButtonProps extends NativeButton {
  /** Whether the viewer likes it, for controlled use, e.g. `liked={post.likedByMe}`. */
  liked?: boolean;
  /** Whether it starts liked when uncontrolled. */
  defaultLiked?: boolean;
  /** Called with the new state on every press, e.g. `(liked) => saveLike(post.id, liked)`. */
  onLikedChange?: (liked: boolean) => void;
  /** Likes from everyone else, e.g. 41. The viewer's own like is added on top, so the number moves with the press. Leave it out for a heart alone. */
  count?: number;
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Turns the count into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the count to screen readers as the button's description, e.g. `(n) => `${n} likes``. */
  describeCount?: (count: number) => string;
  /** Ghost for a row of post actions, outline for a button on its own. */
  variant?: LikeButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: LikeButtonSize;
  /** The button's name. It stays put while aria-pressed says whether it is liked, e.g. "Like Ada’s post". */
  "aria-label"?: string;
}
```

### Types

```ts
export type LikeButtonSize = "sm" | "md" | "lg";

export type LikeButtonVariant = "ghost" | "outline";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/like-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/like-button.tsx`.
