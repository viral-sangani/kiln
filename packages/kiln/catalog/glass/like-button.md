# Like button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A heart toggle with an optional count that blooms its fill and throws sparks when liked.

```tsx
import { LikeButton } from "@kiln/ui/glass";
```

Search words: heart button, favorite, favourite, reaction, like toggle, love button, social action.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { LikeButton } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Like button ────────────────────────────────────────────────────────────────────────────────
export default function LikeButtonDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">Shipped the new invoice editor today. Drafts now save as you type.</p>
      <div className="flex items-center justify-between">
        <span className="text-caption text-ink-muted">{liked ? "You and 41 others" : "41 people like this"}</span>
        <div className="flex items-center gap-1">
          {/* `count` is everyone else's likes; the viewer's own is added on top. */}
          <LikeButton liked={liked} onLikedChange={setLiked} count={41} describeCount={(n) => `${n} likes`} />
          <LikeButton variant="outline" size="sm" aria-label="Like comment" />
        </div>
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

`LikeButton(props: LikeButtonProps)`. Defaults: `defaultLiked = false`, `formatCount = microActionsFormatCount`, `` describeCount = (n) => `${microActionsFormatCount(n)} ${n === 1 ? "like" : "likes"}` ``, `variant = "ghost"`, `size = "md"`, `"aria-label" = "Like"`, `type = "button"`, `className = ""`.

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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/like-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/like-button` in the playground.
