# Bloom menu

Liquid Glass theme · Overlays · component · ported from beUI (MIT)

A button that blooms into a grid of actions from its own centre, such as a Create menu.

```tsx
import { BloomMenu } from "@kilnui/react/glass";
```

Search words: create menu, grid menu, morphing menu, new item menu, quick add, launcher menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { BloomMenu, type BloomMenuItem } from "@kilnui/react/glass";
import { BookImage, FileText, Image, Landmark, Mail, ScanLine } from "lucide-react";

/* Bloom menu: an Add button in a photo archive that blooms into a grid of things to record. Arrow keys move through
   the grid. */
const ADD_ITEMS: BloomMenuItem[] = [
  { id: "photograph", label: "Photograph", icon: <Image /> },
  { id: "album", label: "Album", icon: <BookImage /> },
  { id: "scan", label: "Scan batch", icon: <ScanLine /> },
  { id: "letter", label: "Letter", icon: <Mail /> },
  { id: "loan", label: "Loan", icon: <Landmark /> },
  { id: "note", label: "Note", icon: <FileText /> },
];

export default function BloomMenuDemo() {
  const [added, setAdded] = useState<string | null>(null);
  return (
    <div className="flex min-h-80 w-full flex-col items-center justify-center gap-6">
      <BloomMenu items={ADD_ITEMS} onSelect={(item) => setAdded(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {added ? `New ${added.toLowerCase()} record started` : ""}
      </p>
    </div>
  );
}
```

## API

### BloomMenu

A button that blooms into a grid of actions, growing from its own centre, and folds back into the button when
an action is picked.

`BloomMenu(props: BloomMenuProps)`. Defaults: `label = "Create"`, `icon = <Plus />`, `columns = 3`, `defaultOpen = false`, `className = ""`.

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
  /** The words it writes itself, e.g. { close: "Fermer le menu" }. */
  labels?: Partial<BloomMenuLabels>;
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

/** The words Bloom menu writes itself. */
export interface BloomMenuLabels {
  /** Names the button that folds the menu back. */
  close: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/bloom-menu. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/bloom-menu.tsx`.
