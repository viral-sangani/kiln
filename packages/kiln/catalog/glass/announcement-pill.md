# Announcement pill

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

A small tagged line above a hero; click it and the next announcement rolls in as the pill resizes.

```tsx
import { AnnouncementPill } from "@kiln/ui/glass";
```

Search words: announcement, hero badge, what's new, release pill, eyebrow, launch.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AnnouncementPill } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Announcement pill ──────────────────────────────────────────────────────────────────────────
const ANNOUNCEMENTS = [
  { tag: "New", line: "Kiln 2.4 brings charts that follow your theme" },
  { tag: "Beta", line: "Kiln Studio: edit your tokens visually" },
  { tag: "Guide", line: "Move from hex codes to tokens in an afternoon" },
];

export default function AnnouncementPillDemo() {
  const [index, setIndex] = useState(0);
  const current = ANNOUNCEMENTS[index];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <AnnouncementPill tag={current.tag} onClick={() => setIndex((i) => (i + 1) % ANNOUNCEMENTS.length)}>
        {current.line}
      </AnnouncementPill>
      <AnnouncementPill tag={false} arrow={false}>
        Free for teams of up to five
      </AnnouncementPill>
    </div>
  );
}
```

## API

### AnnouncementPill

`AnnouncementPill(props: AnnouncementPillProps)`. Defaults: `tag = "New"`, `arrow = true`, `className = ""`.

```ts
export interface AnnouncementPillProps {
  /** The announcement line. When it changes (a string), the old line rolls up and the pill eases to the new width. */
  children: ReactNode;
  /** The dark tag before the line, e.g. "New" or "Beta". `false` hides it. */
  tag?: ReactNode | false;
  /** Renders a link; without it the pill is a button (with `onClick`) or plain text. */
  href?: string;
  target?: string;
  rel?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Hide the trailing arrow. */
  arrow?: boolean;
  "aria-label"?: string;
  className?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/announcement-pill.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/announcement-pill` in the playground.
