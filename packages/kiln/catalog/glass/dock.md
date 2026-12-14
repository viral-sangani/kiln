# Dock

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

A floating bar of app icons with tooltips, a gliding highlight on the open one, and optional magnification.

```tsx
import { Dock, DockItem, DockSeparator } from "@kiln/ui/glass";
```

Search words: app dock, macos dock, launcher, icon bar, floating nav, magnify.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Dock, DockItem, DockSeparator } from "@kiln/ui/glass";
import { Calendar, Home, Image, Inbox, Music2, Settings, Trash2 } from "lucide-react";

/* Dock: app icons with tooltips and a highlight that glides to the open one. Hover it slowly to see it magnify. */
const APPS = [
  { id: "home", label: "Home", icon: <Home /> },
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "calendar", label: "Calendar", icon: <Calendar /> },
  { id: "photos", label: "Photos", icon: <Image /> },
  { id: "music", label: "Music", icon: <Music2 /> },
];

export default function DockDemo() {
  const [open, setOpen] = useState("home");
  return (
    <div className="flex min-h-40 w-full min-w-0 items-end justify-center pb-2">
      <Dock aria-label="Apps" magnify>
        {APPS.map((app) => (
          <DockItem key={app.id} label={app.label} active={open === app.id} onClick={() => setOpen(app.id)}>
            {app.icon}
          </DockItem>
        ))}
        <DockSeparator />
        <DockItem label="Settings" active={open === "settings"} onClick={() => setOpen("settings")}>
          <Settings />
        </DockItem>
        <DockItem label="Trash" disabled>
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/dock.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/dock` in the playground.
