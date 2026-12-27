# Dock

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

A floating bar of tool or app icons with tooltips, a gliding highlight on the open one, and optional magnification, for switching between a few main tools.

```tsx
import { Dock, DockItem, DockSeparator } from "@kilnui/react/glass";
```

Search words: app dock, macos dock, launcher, icon bar, floating nav, magnify.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { Dock, DockItem, DockSeparator } from "@kilnui/react/glass";
import { BookImage, CalendarDays, Images, Landmark, ScanLine, Settings, Trash2 } from "lucide-react";

/* Dock: a cataloguer's tools, with tooltips and a highlight that glides to the open one. Hover it slowly to see it
   magnify. */
const TOOLS = [
  { id: "collection", label: "Collection", icon: <Images /> },
  { id: "albums", label: "Albums", icon: <BookImage /> },
  { id: "scans", label: "Scan queue", icon: <ScanLine /> },
  { id: "loans", label: "Loans", icon: <Landmark /> },
  { id: "exhibitions", label: "Exhibitions", icon: <CalendarDays /> },
];

export default function DockDemo() {
  const [open, setOpen] = useState("collection");
  return (
    <div className="flex min-h-40 w-full min-w-0 items-end justify-center pb-2">
      <Dock aria-label="Archive tools" magnify>
        {TOOLS.map((tool) => (
          <DockItem key={tool.id} label={tool.label} active={open === tool.id} onClick={() => setOpen(tool.id)}>
            {tool.icon}
          </DockItem>
        ))}
        <DockSeparator />
        <DockItem label="Settings" active={open === "settings"} onClick={() => setOpen("settings")}>
          <Settings />
        </DockItem>
        <DockItem label="Deleted records" disabled>
          <Trash2 />
        </DockItem>
      </Dock>
    </div>
  );
}
```

## API

### Dock

A floating bar of icon buttons or links, with a highlight that glides to the active one.

`Dock(props: DockProps)`. Defaults: `size = "md"`, `magnify = false`, `"aria-label" = "Dock"`, `className = ""`.

```ts
export interface DockProps extends Omit<ComponentProps<"nav">, "children"> {
  /** DockItem and DockSeparator elements, in order. */
  children: ReactNode;
  /** Item size: sm 36 px, md 44 px, lg 52 px. Default "md". */
  size?: DockSize;
  /** Grows the items near the pointer, like a desktop dock. Off by default and with reduced motion. */
  magnify?: boolean;
  /** Names the navigation, e.g. "Apps". Default "Dock". */
  "aria-label"?: string;
}
```

### DockItem

One icon in a Dock: a button, or a link when it has an `href`.

`DockItem(props: DockItemProps)`. Defaults: `active = false`, `tooltip = true`, `className = ""`.

```ts
export interface DockItemProps extends NativeItem {
  /** Names the item and shows as its tooltip, e.g. "Calendar". */
  label: string;
  /** The item's icon, e.g. `<Calendar />`. */
  children: ReactNode;
  /** Renders a link to this address instead of a button, e.g. "/calendar". */
  href?: string;
  /** Marks the current page: the highlight sits behind this item, and it gets aria-current. */
  active?: boolean;
  /** Hides the tooltip, e.g. when a menu opens from this item. */
  tooltip?: boolean;
}
```

### DockSeparator

A thin rule between groups of items in a Dock.

`DockSeparator(props: DockSeparatorProps)`. Defaults: `className = ""`.

```ts
export interface DockSeparatorProps extends Omit<ComponentProps<"span">, "children"> {}
```

### Types

```ts
export type DockSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/dock. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/dock.tsx`.
