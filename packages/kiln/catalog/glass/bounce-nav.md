# Bounce nav

Liquid Glass theme · Navigation · component · ported from beUI (MIT)

A vertical list of links whose small dot hops along an arc to the current page.

```tsx
import { BounceNav } from "@kiln/ui/glass";
```

Search words: sidebar nav, side navigation, vertical nav, nav indicator, menu list, active dot.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { BounceNav, type BounceNavItem } from "@kiln/ui/glass";
import { BarChart3, Home, Inbox, ListTodo, Pencil, Pin } from "lucide-react";

/* Bounce nav: a sidebar list whose dot hops along an arc to the page you pick. */
const SIDEBAR: BounceNavItem[] = [
  { id: "today", label: "Today", icon: <Home /> },
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "tasks", label: "My tasks", icon: <ListTodo /> },
  { id: "notes", label: "Notes", icon: <Pencil /> },
  { id: "pinned", label: "Pinned", icon: <Pin /> },
  { id: "reports", label: "Reports", icon: <BarChart3 />, disabled: true },
];

export default function BounceNavDemo() {
  const [page, setPage] = useState("today");
  return (
    <div className="flex w-full max-w-sm gap-6">
      <BounceNav aria-label="Workspace" items={SIDEBAR} value={page} onValueChange={setPage} className="w-44 shrink-0" />
      <p className="self-center text-body text-ink-muted">
        Showing <span className="font-medium text-ink">{SIDEBAR.find((item) => item.id === page)?.label}</span>
      </p>
    </div>
  );
}
```

## API

### BounceNav

A column of links or buttons with a small dot that hops along an arc to the current one.

`BounceNav(props: BounceNavProps)`. Defaults: `"aria-label" = "Sidebar navigation"`, `className = ""`.

```ts
export interface BounceNavProps extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  /** The rows, in order. */
  items: BounceNavItem[];
  /** The current row's id, when you control it, e.g. from the router. */
  value?: string;
  /** The current row at first when uncontrolled. Default: the first item. */
  defaultValue?: string;
  /** Called with the id when a row is picked. */
  onValueChange?: (id: string) => void;
  /** Names the navigation. Default "Sidebar navigation". */
  "aria-label"?: string;
}
```

### Types

```ts
export interface BounceNavItem {
  /** Unique key, used as the value, e.g. "inbox". */
  id: string;
  /** The row's text, e.g. "Inbox". */
  label: ReactNode;
  /** Renders a link to this address instead of a button, e.g. "/inbox". */
  href?: string;
  /** A 16 px glyph before the label, e.g. `<Inbox />`. */
  icon?: ReactNode;
  /** Dims the row and stops it being picked. */
  disabled?: boolean;
  /** Where the link opens, e.g. "_blank". Only with `href`. */
  target?: "_blank" | "_self" | "_parent" | "_top";
  /** Link rel. Default "noreferrer noopener" with a "_blank" target. */
  rel?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/bounce-nav.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/bounce-nav` in the playground.
