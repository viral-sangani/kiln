# Hover highlight

Liquid Glass theme · Effects · component · ported from beUI (MIT)

A soft pill that glides between the items of a list or nav to follow the pointer and keyboard focus.

```tsx
import { HoverHighlight } from "@kiln/ui/glass";
```

Search words: hover background, shared layout, sliding highlight, magic hover, nav hover, animated menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { HoverHighlight } from "@kiln/ui/glass";
import { Bell, CreditCard, Plug, User, Users } from "lucide-react";
import { useState } from "react";

/* Hover highlight: a settings menu whose pill glides to the pointed or focused item. */
const SETTINGS = [
  { id: "profile", label: "Profile", icon: <User /> },
  { id: "notifications", label: "Notifications", icon: <Bell /> },
  { id: "billing", label: "Billing", icon: <CreditCard /> },
  { id: "team", label: "Team members", icon: <Users /> },
  { id: "integrations", label: "Integrations", icon: <Plug /> },
];

export default function HoverHighlightDemo() {
  const [current, setCurrent] = useState("profile");
  return (
    <nav aria-label="Settings" className="w-full max-w-60 rounded-panel bg-panel p-1.5 shadow-resting">
      <HoverHighlight as="ul" insetX={0} className="flex flex-col gap-0.5">
        {SETTINGS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={current === item.id ? "page" : undefined}
              onClick={() => setCurrent(item.id)}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-3 text-left text-body text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-signal aria-[current=page]:font-medium aria-[current=page]:text-ink [&_svg]:size-4"
            >
              {item.icon}
              {item.label}
            </button>
          </li>
        ))}
      </HoverHighlight>
    </nav>
  );
}
```

## API

### HoverHighlight

A list or a row whose items share one soft pill that glides to whichever item is pointed at or focused, as in a
site's nav or a settings menu. The pill stays on a focused item when the pointer leaves, so the keyboard position
stays visible.

`HoverHighlight(props: HoverHighlightProps)`. Defaults: `as = "div"`, `orientation = "vertical"`, `insetX = 12`, `insetY = 0`, `pillClassName = ""`, `className = ""`.

```ts
export interface HoverHighlightProps extends Omit<ComponentProps<"div">, "children" | "ref"> {
  /** The items: each child (an <li>, an <a>, a <button>, a row) gets the pill when it is pointed at or holds focus. */
  children: ReactNode;
  /** The element: "ul" for a list of <li> children, "nav" for a row of links. */
  as?: HoverHighlightElement;
  /** How the items are laid out: a column ("vertical", the default) or a row. */
  orientation?: HoverHighlightOrientation;
  /** How far the pill reaches past each item's sides, in px, e.g. 12, so text inside keeps its own alignment. */
  insetX?: number;
  /** How far the pill reaches past each item's top and bottom, in px, e.g. 4. */
  insetY?: number;
  /** Classes for the moving pill, e.g. "bg-signal-wash" for an accent highlight. */
  pillClassName?: string;
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export type HoverHighlightElement = "div" | "ul" | "nav";

export type HoverHighlightOrientation = "vertical" | "horizontal";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/hover-highlight.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/hover-highlight` in the playground.
