# Rating

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

Stars that show an average score or let someone leave their own, with a word for each level.

```tsx
import { Rating } from "@kiln/ui/glass";
```

Search words: star rating, review, stars, feedback score, average rating.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Rating } from "@kiln/ui/glass";
import { useId, useState } from "react";

/* Rating: a read-only average, a compact chip, and a guest leaving their own score. */
const STAY_WORDS = ["Poor", "Fair", "Good", "Great", "Excellent"];

export default function RatingDemo() {
  const questionId = useId();
  const [stars, setStars] = useState(0);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate text-body font-medium text-ink">Harbor Loft, Lisbon</p>
          <Rating readOnly value={4.6} count={2184} size="sm" aria-label="Guest rating" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-label text-ink-muted">Host</span>
          <Rating variant="compact" value={4.9} count={318} aria-label="Host rating" />
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <p id={questionId} className="text-body font-medium text-ink">
          How was your stay?
        </p>
        <Rating aria-labelledby={questionId} size="lg" step={1} labels={STAY_WORDS} value={stars} onValueChange={setStars} />
        <p aria-live="polite" className="text-label text-ink-muted">
          {stars > 0 ? `Thanks! You gave Harbor Loft ${stars} out of 5.` : "Pick a star. Pick it again to clear it."}
        </p>
      </div>
    </div>
  );
}
```

## API

### Rating

`Rating(props: RatingProps)`. Defaults: `defaultValue = 0`, `max = 5`, `step = 0.5`, `readOnly = false`, `disabled = false`, `allowClear = true`, `variant = "stars"`, `size = "md"`, `countLabel = "reviews"`, `locale = "en-US"`, `className = ""`.

```ts
export interface RatingProps {
  /** The rating, 0 to `max`. Read-only ratings can carry any decimal (4.6); the stars round it to the nearest half. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Number of stars (5). */
  max?: number;
  /** 0.5 allows half stars: the left half of a star picks .5. */
  step?: 0.5 | 1;
  /** Shows the rating without letting anyone change it. */
  readOnly?: boolean;
  disabled?: boolean;
  /** Clicking the current value again clears it to 0. */
  allowClear?: boolean;
  /** Stars: a row of stars. Compact: one star with the number, for lists and tables. */
  variant?: RatingVariant;
  /** Star size: 16, 20 or 24 px. */
  size?: RatingSize;
  /** The number beside the stars (4.6). It follows the hover preview when interactive. */
  showValue?: boolean;
  /** Reviews behind the rating; shows “4.6 · 2,184 reviews”. */
  count?: number;
  /** Noun after the count (reviews). */
  countLabel?: string;
  /** BCP 47 locale for the numbers, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  /** A word per whole star, e.g. ["Poor", "Fair", "Good", "Great", "Excellent"]; shown beside the stars. */
  labels?: string[];
  /** Posts the value with a form. */
  name?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}
```

### Types

```ts
export type RatingSize = "sm" | "md" | "lg";

export type RatingVariant = "stars" | "compact";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/rating.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/rating` in the playground.
