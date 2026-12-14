# Bloom menu

Liquid Glass theme · Overlays · component · ported from beUI (MIT)

A button that blooms into a grid of actions from its own centre, such as a Create menu.

```tsx
import { BloomMenu } from "@kiln/ui/glass";
```

Search words: create menu, grid menu, morphing menu, new item menu, quick add, launcher menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { BloomMenu, type BloomMenuItem } from "@kiln/ui/glass";
import { CalendarPlus, CheckSquare, Receipt, StickyNote, UserPlus, Vote } from "lucide-react";

/* Bloom menu: a Create button that blooms into a grid of things to make. Arrow keys move through the grid. */
const CREATE_ITEMS: BloomMenuItem[] = [
  { id: "note", label: "Note", icon: <StickyNote /> },
  { id: "task", label: "Task", icon: <CheckSquare /> },
  { id: "event", label: "Event", icon: <CalendarPlus /> },
  { id: "contact", label: "Contact", icon: <UserPlus /> },
  { id: "expense", label: "Expense", icon: <Receipt /> },
  { id: "poll", label: "Poll", icon: <Vote /> },
];

export default function BloomMenuDemo() {
  const [made, setMade] = useState<string | null>(null);
  return (
    <div className="flex min-h-80 w-full flex-col items-center justify-center gap-6">
      <BloomMenu items={CREATE_ITEMS} onSelect={(item) => setMade(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {made ? `New ${made.toLowerCase()} created` : ""}
      </p>
    </div>
  );
}
```

## API

### BloomMenu

A button that blooms into a grid of actions, growing from its own centre, and folds back into the button when
an action is picked.

`BloomMenu(props: BloomMenuProps)`. Defaults: `label = "Create"`, `icon = <Plus />`, `columns = 3`, `defaultOpen = false`, `closeLabel = "Close menu"`, `className = ""`.

```ts
export interface BloomMenuProps extends Omit<ComponentProps<"div">, "children" | "onSelect"> {
  /** The cells of the grid, in reading order. */
  items: BloomMenuItem[];
  /** Called with the picked item; the menu then closes and focus returns to the trigger. */
  onSelect?: (item: BloomMenuItem) => void;
  /** The trigger's text and the menu's heading. Default "Create". */
  label?: string;
  /** The trigger's glyph after its text. Default a plus. */
  icon?: ReactNode;
  /** Cells per row. Default 3. */
  columns?: number;
  /** Whether the menu is open, when you control it. */
  open?: boolean;
  /** Whether the menu is open at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the menu opens and false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /** Names the close button. Default "Close menu". */
  closeLabel?: string;
}
```

### Types

```ts
export interface BloomMenuItem {
  /** Unique key, e.g. "doc". */
  id: string;
  /** Text under the icon, e.g. "Doc". */
  label: string;
  /** A 20 px glyph above the label, e.g. `<FileText />`. */
  icon: ReactNode;
  /** Shows the item but stops it being picked. */
  disabled?: boolean;
  /** Runs when this item is picked, before the menu's `onSelect`. */
  onSelect?: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/bloom-menu.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/bloom-menu` in the playground.
