# Icon button

Liquid Glass theme · Actions · component · ported from UI Stacks (MIT)

A glyph-only button in four styles, round or square, that can act as a toggle or carry an unread dot.

```tsx
import { IconButton } from "@kilnui/react/glass";
```

Search words: icon button, toolbar button, toggle button, glyph, unread dot, square button, round button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { IconButton } from "@kilnui/react/glass";
import { Bell, Bold, Ellipsis, Italic, List, ListPlus, Minus, Plus, Share2, Star } from "lucide-react";
import { useState, type ReactNode } from "react";

type Mark = "bold" | "italic" | "list";

const MARKS: { id: Mark; label: string; icon: ReactNode }[] = [
  { id: "bold", label: "Bold", icon: <Bold /> },
  { id: "italic", label: "Italic", icon: <Italic /> },
  { id: "list", label: "Bulleted list", icon: <List /> },
];

export default function IconButtonDemo() {
  const [serves, setServes] = useState(4);
  const [starred, setStarred] = useState(false);
  const [unread, setUnread] = useState(2);
  const [note, setNote] = useState("Shakshuka · 30 min");
  const [marks, setMarks] = useState<Record<Mark, boolean>>({ bold: false, italic: true, list: false });

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      {/* A recipe header: quiet ghost buttons, a pressed toggle and an unread dot. */}
      <div className="flex items-center gap-1 rounded-panel bg-panel p-2 ps-4 shadow-resting">
        <p role="status" className="me-auto truncate text-label text-ink">
          {note}
        </p>
        <IconButton
          aria-label="Favourite"
          aria-pressed={starred}
          onClick={() => {
            setStarred(!starred);
            setNote(starred ? "Removed from favourites" : "Added to favourites");
          }}
        >
          <Star className={starred ? "fill-current" : undefined} />
        </IconButton>
        <IconButton aria-label="Share recipe" onClick={() => setNote("Link ready to share")}>
          <Share2 />
        </IconButton>
        <IconButton
          aria-label={unread > 0 ? `Comments, ${unread} new` : "Comments"}
          indicator={unread > 0}
          onClick={() => {
            setUnread(0);
            setNote("2 new comments on Shakshuka");
          }}
        >
          <Bell />
        </IconButton>
        <IconButton aria-label="More actions" onClick={() => setNote("More actions")}>
          <Ellipsis />
        </IconButton>
      </div>

      {/* A servings stepper: outline buttons either side of the number. */}
      <div className="flex items-center justify-between rounded-panel bg-panel px-4 py-2 shadow-resting">
        <span className="text-label text-ink">Servings</span>
        <div className="flex items-center gap-2">
          <IconButton variant="outline" size="sm" aria-label="Fewer servings" disabled={serves <= 1} onClick={() => setServes((n) => n - 1)}>
            <Minus />
          </IconButton>
          <span aria-live="polite" className="w-6 text-center text-body font-medium tabular-nums text-ink">
            {serves}
          </span>
          <IconButton variant="outline" size="sm" aria-label="More servings" disabled={serves >= 12} onClick={() => setServes((n) => n + 1)}>
            <Plus />
          </IconButton>
        </div>
      </div>

      {/* Square toggles for the method editor, and a solid button to add a step. */}
      <div className="flex items-center justify-between rounded-panel bg-panel px-3 py-2 shadow-resting">
        <div role="group" aria-label="Text formatting" className="flex items-center gap-1">
          {MARKS.map((m) => (
            <IconButton
              key={m.id}
              shape="square"
              size="sm"
              variant={marks[m.id] ? "soft" : "ghost"}
              aria-label={m.label}
              aria-pressed={marks[m.id]}
              onClick={() => setMarks((all) => ({ ...all, [m.id]: !all[m.id] }))}
            >
              {m.icon}
            </IconButton>
          ))}
        </div>
        <IconButton variant="solid" size="sm" aria-label="Add a step" onClick={() => setNote("Step 6 added")}>
          <ListPlus />
        </IconButton>
      </div>
    </div>
  );
}
```

## API

### IconButton

`IconButton(props: IconButtonProps)`. Defaults: `variant = "ghost"`, `shape = "circle"`, `size = "md"`, `indicator = false`, `type = "button"`, `className = ""`.

```ts
export interface IconButtonProps extends NativeButton {
  /** Required: the button has no visible text. Mention the indicator too, e.g. "Notifications, 3 unread". */
  "aria-label": string;
  /** The glyph. Sized for you: 16 px at XS, 20 px from SM. */
  children: ReactNode;
  /** The Figma "Style" axis. */
  variant?: IconButtonVariant;
  shape?: IconButtonShape;
  /** 28, 32, 36 and 40 px. */
  size?: IconButtonSize;
  /** A small dot in the top corner, e.g. unread notifications. It pops in and out. */
  indicator?: boolean;
}
```

### Types

```ts
export type IconButtonVariant = "solid" | "outline" | "ghost" | "soft";

export type IconButtonShape = "circle" | "square";

export type IconButtonSize = "xs" | "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/icon-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/icon-button.tsx`.
