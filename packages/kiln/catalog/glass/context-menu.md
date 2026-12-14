# Context menu

Liquid Glass theme · Overlays · component · ported from Arc (MIT)

A menu that opens where you right-click or long-press an item, or on Shift+F10, with the same rows as Dropdown menu.

```tsx
import { ContextMenu } from "@kiln/ui/glass";
```

Search words: context menu, right-click menu, long press menu, secondary click, shortcut menu, radix context menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { IconButton } from "@kiln/ui/glass";
import { useState } from "react";
import { DropdownMenu, type DropdownMenuEntry } from "@kiln/ui/glass";
import { ContextMenu } from "@kiln/ui/glass";
import { Link2, MoreHorizontal, Star, Trash2 } from "lucide-react";
import { Apple, Mountain, Sailboat } from "lucide-react";

/* Context menu: right-click, long-press, or Shift+F10 on a photo. The same actions sit behind its "⋯" button. */
// Stand-ins for photos: a wash of colour and a glyph for each scene.
const PHOTOS = [
  { id: "harbour", title: "Harbour at dusk", scene: <Sailboat />, look: "from-ai-wash to-signal-wash text-signal-ink" },
  { id: "market", title: "Morning market", scene: <Apple />, look: "from-caution-wash to-positive-wash text-caution-ink" },
  { id: "ridge", title: "Ridge trail", scene: <Mountain />, look: "from-positive-wash to-signal-wash text-positive-ink" },
];

const PHOTO_ACTIONS: DropdownMenuEntry[] = [
  { id: "open", label: "Open" },
  { id: "favourite", label: "Add to favourites", icon: <Star /> },
  { id: "copy-link", label: "Copy link", icon: <Link2 />, shortcut: ["⌘", "L"] },
  { type: "separator" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger" },
];

export default function ContextMenuDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-label text-ink-muted">Right-click a photo, long-press it, or focus it and press Shift+F10.</p>
      <div className="grid grid-cols-3 gap-2">
        {PHOTOS.map((photo) => (
          <ContextMenu
            key={photo.id}
            items={PHOTO_ACTIONS}
            menuLabel={`Actions for ${photo.title}`}
            onAction={(id) => setLast(`${id} · ${photo.title}`)}
            className="relative"
          >
            <button
              type="button"
              className="flex w-full flex-col gap-1.5 rounded-control text-left outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              onClick={() => setLast(`open · ${photo.title}`)}
            >
              <span aria-hidden className={`grid aspect-[4/3] w-full place-items-center rounded-control bg-linear-to-br shadow-hairline [&_svg]:size-7 ${photo.look}`}>
                {photo.scene}
              </span>
              <span className="truncate px-0.5 text-label text-ink">{photo.title}</span>
            </button>
            {/* The same actions, in plain sight: a context menu alone is hard to discover. */}
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label={`More actions for ${photo.title}`} size="xs" variant="soft" className="absolute right-1.5 top-1.5">
                  <MoreHorizontal />
                </IconButton>
              }
              items={PHOTO_ACTIONS}
              onAction={(id) => setLast(`${id} · ${photo.title}`)}
            />
          </ContextMenu>
        ))}
      </div>
      <p className="text-label text-ink-muted" aria-live="polite">
        {last ? `Picked: ${last}` : "Nothing picked yet"}
      </p>
    </div>
  );
}
```

## API

### ContextMenu

A menu that opens where you right-click an area, long-press it on a touch screen, or press Shift+F10 or the Menu
key while something in it has focus. Rows and keys are Dropdown menu's. A context menu is hard to discover, so
offer the same actions somewhere visible too, such as a "More" Dropdown menu, and make the area or something in it
focusable so keyboard users can reach the menu.

`ContextMenu(props: ContextMenuProps)`. Defaults: `defaultOpen = false`, `menuLabel = "Actions"`, `disabled = false`, `longPress = true`, `menuClassName = ""`, `className = ""`.

```ts
export interface ContextMenuProps extends Omit<ComponentProps<"div">, "onContextMenu"> {
  /** The rows, as in Dropdown menu: actions, checkbox rows, radio groups, groups, separators and submenus. */
  items: DropdownMenuEntry[];
  /** Called with the id of the action row that was picked, e.g. (id) => run(id, file). */
  onAction?: (id: string) => void;
  /** Controlled open state. Opened from outside, the menu shows at the area's top-left corner. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Names the menu for screen readers, e.g. "Actions for budget.xlsx". */
  menuLabel?: string;
  /** Leaves the browser's own context menu in place. */
  disabled?: boolean;
  /** A long press with a finger or pen opens the menu. Turn it off where a long press already means something. */
  longPress?: boolean;
  /** Menu width in px, e.g. 240. */
  menuWidth?: number;
  /** Classes for the menu panel. */
  menuClassName?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/context-menu.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/context-menu` in the playground.
