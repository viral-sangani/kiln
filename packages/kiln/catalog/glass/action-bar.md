# Action bar

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A floating toolbar of icon actions whose labels slide out when it is hovered or focused.

```tsx
import { ActionBar } from "@kiln/ui/glass";
```

Search words: expandable toolbar, floating toolbar, selection actions, bulk actions, icon bar, expanding action bar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { ActionBar, type ActionBarItem } from "@kiln/ui/glass";
import { Archive, Clock3, Forward, Reply, Trash2 } from "lucide-react";

/* Action bar: a floating toolbar for a selected email. It shows icons at rest and its labels on hover or focus. */
const MAIL_ACTIONS: ActionBarItem[] = [
  { id: "reply", label: "Reply", icon: <Reply />, shortcut: ["R"] },
  { id: "forward", label: "Forward", icon: <Forward />, shortcut: ["F"] },
  { id: "snooze", label: "Snooze", icon: <Clock3 />, badge: 2 },
  { id: "archive", label: "Archive", icon: <Archive />, shortcut: ["E"] },
  { id: "delete", label: "Delete", icon: <Trash2 /> },
];

export default function ActionBarDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ActionBar aria-label="Email actions" items={MAIL_ACTIONS} onAction={(item) => setLast(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ? `${last} chosen` : "Hover or tab into the bar"}
      </p>
    </div>
  );
}
```

## API

### ActionBar

A floating pill of icon buttons whose labels slide out when you hover or tab into it, and fold away when you leave.
A toolbar: Tab reaches it once and the arrow keys move between actions.

`ActionBar(props: ActionBarProps)`. Defaults: `defaultExpanded = false`, `size = "md"`, `expandOnHover = true`, `expandOnFocus = true`, `collapseDelay = 90`, `className = ""`.

```ts
export interface ActionBarProps extends NativeDiv {
  /** The actions, in order, as icon buttons. */
  items: ActionBarItem[];
  /** Whether the labels show, when you control it. */
  expanded?: boolean;
  /** Whether the labels show at first when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** Called with true when the bar opens and false when it folds. */
  onExpandedChange?: (expanded: boolean) => void;
  /** The current action's id, e.g. the tool in use. Falls back to an item's own `active`. */
  activeId?: string;
  /** Called with the item after its own `onClick`. */
  onAction?: (item: ActionBarItem) => void;
  /** 36 or 44 px tall. Default md. */
  size?: ActionBarSize;
  /**
   * Opens when a hovering pointer rests on the bar. Default true. With no hover on touch, the first tap opens the
   * bar and the second one acts; set false to make every tap act at once.
   */
  expandOnHover?: boolean;
  /** Opens when keyboard focus moves into the bar. Default true. */
  expandOnFocus?: boolean;
  /** How long it waits before folding after the pointer or focus leaves, in ms. Default 90. */
  collapseDelay?: number;
  /** Names the toolbar, e.g. "Post actions". */
  "aria-label": string;
}
```

### Types

```ts
export type ActionBarSize = "sm" | "md";

export interface ActionBarItem {
  /** Unique key, matched against `activeId`, e.g. "comment". */
  id: string;
  /** The action's name, shown beside the icon while the bar is open, e.g. "Comment". */
  label: string;
  /** A 16 px glyph shown at all times, e.g. `<MessageSquare />`. */
  icon: ReactNode;
  /** Runs when the action is pressed, before the bar's `onAction`. */
  onClick?: () => void;
  /** Greys the action out and skips it with the arrow keys. */
  disabled?: boolean;
  /** Marks this action as the current one, e.g. the tool in use. `activeId` does the same from the bar. */
  active?: boolean;
  /** A small count on the button, e.g. 3. It sits on the corner while the bar is folded. */
  badge?: ReactNode;
  /** Its keyboard shortcut, shown after the label on wider screens, e.g. ["⌘", "K"]. */
  shortcut?: string[];
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/action-bar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/action-bar` in the playground.
