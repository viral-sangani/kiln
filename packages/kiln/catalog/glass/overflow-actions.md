# Overflow actions

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A row of main actions whose extra actions slide out of a More button instead of a dropdown.

```tsx
import { OverflowActions } from "@kiln/ui/glass";
```

Search words: more actions, overflow menu, kebab, action group, expandable buttons, secondary actions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { OverflowActions, type OverflowActionsItem } from "@kiln/ui/glass";
import { Copy, FileDown, FolderInput, MessageSquare, Share2 } from "lucide-react";

/* Overflow actions: two actions always show; the rest slide out of the More button. */
const DOC_PRIMARY: OverflowActionsItem[] = [
  { id: "share", label: "Share", icon: <Share2 /> },
  { id: "comment", label: "Comment", icon: <MessageSquare /> },
];

const DOC_MORE: OverflowActionsItem[] = [
  { id: "duplicate", label: "Duplicate", icon: <Copy /> },
  { id: "move", label: "Move", icon: <FolderInput /> },
  { id: "export", label: "Export", icon: <FileDown /> },
];

export default function OverflowActionsDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <OverflowActions aria-label="Document actions" primaryActions={DOC_PRIMARY} overflowActions={DOC_MORE} onAction={(item) => setLast(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ? `${last} chosen` : "Nothing chosen yet"}
      </p>
    </div>
  );
}
```

## API

### OverflowActions

A row of the actions people use most, with a toggle that slides the rest out beside them in place, instead of
hiding them in a menu.

`OverflowActions(props: OverflowActionsProps)`. Defaults: `defaultExpanded = false`, `collapseOnAction = false`, `size = "md"`, `toggleLabel = "More actions"`, `className = ""`.

```ts
export interface OverflowActionsProps extends NativeDiv {
  /** Actions that always show, e.g. Edit and Share. */
  primaryActions: OverflowActionsItem[];
  /** Extra actions that slide out beside them when the toggle opens, e.g. Duplicate, Move and Archive. */
  overflowActions: OverflowActionsItem[];
  /** Whether the extras show, when you control it. */
  expanded?: boolean;
  /** Whether the extras show at first when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** Called with true when the extras open and false when they fold. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Called with the item after its own `onClick`. */
  onAction?: (item: OverflowActionsItem) => void;
  /** Folds the extras after any action runs. Default false. */
  collapseOnAction?: boolean;
  /** 32 or 36 px buttons. Default md. */
  size?: OverflowActionsSize;
  /** Names the toggle, e.g. "More actions". Its open state is read from aria-expanded. */
  toggleLabel?: string;
  /** Names the group, e.g. "Document actions". */
  "aria-label"?: string;
}
```

### Types

```ts
export type OverflowActionsSize = "sm" | "md";

export interface OverflowActionsItem {
  /** Unique key, e.g. "duplicate". */
  id: string;
  /** The button's text, e.g. "Duplicate". */
  label: string;
  /** A glyph before the label, e.g. `<Copy />`. */
  icon?: ReactNode;
  /** Runs when it is pressed, before the group's `onAction`. */
  onClick?: () => void;
  /** Greys the button out. */
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/overflow-actions.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/overflow-actions` in the playground.
