# Overflow actions

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A few main actions as buttons, with the rest sliding out of a More button in the same row instead of a menu.

```tsx
import { OverflowActions } from "@kilnui/react/glass";
```

Search words: more actions, overflow menu, kebab, action group, expandable buttons, secondary actions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { OverflowActions, type OverflowActionsItem } from "@kilnui/react/glass";
import { CalendarPlus, Copy, FolderInput, Pencil, Printer } from "lucide-react";

/* Two actions always show; the rest slide out of the More button. */
const PRIMARY: OverflowActionsItem[] = [
  { id: "edit", label: "Edit", icon: <Pencil /> },
  { id: "plan", label: "Add to week", icon: <CalendarPlus /> },
];

const MORE: OverflowActionsItem[] = [
  { id: "duplicate", label: "Duplicate", icon: <Copy /> },
  { id: "move", label: "Move to collection", icon: <FolderInput /> },
  { id: "print", label: "Print", icon: <Printer /> },
];

const DONE: Record<string, string> = {
  edit: "Editing Cardamom buns",
  plan: "Added to Saturday",
  duplicate: "Cardamom buns (copy) created",
  move: "Choose a collection",
  print: "Printing 2 pages",
};

export default function OverflowActionsDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-md min-w-0 flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium text-ink">Cardamom buns</p>
        <p className="text-caption text-ink-muted">Makes 12 · 3 h, mostly rising</p>
      </div>
      <OverflowActions className="self-start" aria-label="Recipe actions" primaryActions={PRIMARY} overflowActions={MORE} onAction={(item) => setLast(DONE[item.id])} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ?? ""}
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

Live demo: https://kiln.sidemaxx.ing/glass/actions/overflow-actions. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/overflow-actions.tsx`.
