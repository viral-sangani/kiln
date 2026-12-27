# Announcement pill

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

A small tagged line above a hero that links to the news; change its text and the new line rolls in as the pill resizes.

```tsx
import { AnnouncementPill, announcementPillLabels } from "@kiln/ui/glass";
```

Search words: announcement, hero badge, what's new, release pill, eyebrow, launch.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AnnouncementPill } from "@kiln/ui/glass";
import { useState } from "react";

// Press the first pill to roll to the next notice.
const NOTICES = [
  { tag: "New", line: "Weekly orders: your loaf, baked every Saturday" },
  { tag: "Back", line: "Hot cross buns until Easter Monday" },
  { tag: "Closed", line: "Summer break from 11 to 18 August" },
];

export default function AnnouncementPillDemo() {
  const [index, setIndex] = useState(0);
  const current = NOTICES[index];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <AnnouncementPill tag={current.tag} onClick={() => setIndex((i) => (i + 1) % NOTICES.length)}>
        {current.line}
      </AnnouncementPill>
      <AnnouncementPill tag={false} arrow={false}>
        Free collection from the shop on Mill Lane
      </AnnouncementPill>
    </div>
  );
}
```

## API

### AnnouncementPill

`AnnouncementPill(props: AnnouncementPillProps)`. Defaults: `arrow = true`, `className = ""`.

```ts
export interface AnnouncementPillProps extends Native {
  /** The announcement line. When it changes (a string), the old line rolls up and the pill eases to the new width. */
  children: ReactNode;
  /** The dark tag before the line, e.g. "Beta". Default `labels.tag` ("New"); `false` hides it. */
  tag?: ReactNode | false;
  /** Renders a link; without it the pill is a button (with `onClick`) or plain text. */
  href?: string;
  /** The link's target, e.g. "_blank". */
  target?: string;
  /** The link's rel; "noreferrer" by default for a new tab. */
  rel?: string;
  /** Makes the pill a button when there is no `href`. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Hide the trailing arrow. */
  arrow?: boolean;
  /** Replace any built-in word. */
  labels?: Partial<AnnouncementPillLabels>;
  /** The root: a link, a button or a paragraph. */
  ref?: Ref<HTMLElement>;
}
```

### Also exported

```ts
/** Every word the pill writes itself. */
const announcementPillLabels = {
  /** The tag, unless `tag` says otherwise. */
  tag: "New",
  /** Read after a link that opens a new tab. */
  newTab: " (opens in a new tab)",
}
```

### Types

```ts
export type AnnouncementPillLabels = typeof announcementPillLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/announcement-pill. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/announcement-pill.tsx`.
