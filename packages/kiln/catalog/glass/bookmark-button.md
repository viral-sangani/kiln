# Bookmark button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A save toggle whose ribbon fills and stamps a check, with or without its Save and Saved words.

```tsx
import { BookmarkButton } from "@kiln/ui/glass";
```

Search words: save button, bookmark toggle, read later, save for later, ribbon, saved items.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { BookmarkButton } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Bookmark button ────────────────────────────────────────────────────────────────────────────
const READS = [
  { id: "r1", title: "Pricing pages that convert", meta: "8 min read" },
  { id: "r2", title: "Writing release notes people read", meta: "5 min read" },
];

export default function BookmarkButtonDemo() {
  const [saved, setSaved] = useState<Record<string, boolean>>({ r2: true });
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <BookmarkButton className="self-center" />
      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {READS.map((read) => (
          <li key={read.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-body font-medium leading-5 text-ink">{read.title}</p>
              <p className="text-caption text-ink-muted">{read.meta}</p>
            </div>
            <BookmarkButton
              showLabel={false}
              variant="ghost"
              size="sm"
              aria-label={`Save ${read.title}`}
              saved={saved[read.id] ?? false}
              onSavedChange={(next) => setSaved((current) => ({ ...current, [read.id]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## API

### BookmarkButton

A save toggle. Saving drops a filled ribbon into the bookmark from above; it lands with a little spring and a check
cuts into it while the label rolls to Saved. Unsaving lifts the ribbon back out of the top. With reduced motion the
ribbon fades in and out.

`BookmarkButton(props: BookmarkButtonProps)`. Defaults: `defaultSaved = false`, `label = "Save"`, `savedLabel = "Saved"`, `showLabel = true`, `variant = "outline"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface BookmarkButtonProps extends NativeButton {
  /** Whether the item is saved, for controlled use, e.g. `saved={article.saved}`. */
  saved?: boolean;
  /** Whether it starts saved when uncontrolled. */
  defaultSaved?: boolean;
  /** Called with the new state on every press, e.g. `(saved) => saveForLater(article.id, saved)`. */
  onSavedChange?: (saved: boolean) => void;
  /** The word before saving, and the button's name unless `aria-label` says more, e.g. "Bookmark". */
  label?: string;
  /** The word once saved, e.g. "Bookmarked". */
  savedLabel?: string;
  /** Shows the word next to the ribbon. Without it the button is a round icon with a tooltip. */
  showLabel?: boolean;
  /** Outline for a button on its own, ghost for a row of post actions. */
  variant?: BookmarkButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: BookmarkButtonSize;
  /** The button's name, steady while aria-pressed says whether it is saved, e.g. "Save Pricing for teams". */
  "aria-label"?: string;
}
```

### Types

```ts
export type BookmarkButtonSize = "sm" | "md" | "lg";

export type BookmarkButtonVariant = "outline" | "ghost";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/bookmark-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/bookmark-button` in the playground.
