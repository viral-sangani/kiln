# Connection stack

Liquid Glass theme · Data display · recipe · original Kiln work

Connected apps as overlapping cards in their own colours, each with its state and a Connect button.

```tsx
import { ConnectionStack } from "@kilnui/react/glass";
```

Search words: integrations, connected apps, wallet cards, stacked cards, app list, linked accounts, card stack, connectors.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ConnectionStack, type ConnectionStackItem } from "@kilnui/react/glass";
import { CalendarDays, Inbox, Receipt, Sprout } from "lucide-react";
import { useState } from "react";

/* The apps a plant shop's assistant can use, each in its own colour. Press Connect on Till, or turn one off. */
const APPS: ConnectionStackItem[] = [
  { id: "inbox", name: "Inbox", description: "Draft replies", icon: <Inbox />, color: "oklch(0.8 0.09 300)" },
  { id: "diary", name: "Diary", description: "Schedule visits", icon: <CalendarDays />, color: "oklch(0.86 0.15 92)" },
  { id: "stock", name: "Stock", description: "Count and reorder", icon: <Sprout />, color: "oklch(0.34 0.06 155)", ink: "light" },
  { id: "till", name: "Till", description: "Pay suppliers", icon: <Receipt />, color: "oklch(0.72 0.18 42)" },
];

export default function ConnectionStackDemo() {
  const [connected, setConnected] = useState(["inbox", "diary", "stock"]);
  return (
    <div className="w-full max-w-sm">
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h3 className="text-title font-semibold tracking-[-0.02em] text-ink">Apps</h3>
        <p className="text-label text-ink-muted">
          {connected.length} of {APPS.length} connected
        </p>
      </div>
      <ConnectionStack items={APPS} value={connected} onValueChange={setConnected} />
    </div>
  );
}
```

## API

### ConnectionStack

The apps an account or an assistant can use, as a stack of coloured cards that overlap like cards in a wallet. Each
says what it may do and is connected or disconnected from its own button. A card rises a little under the pointer or
while its button has focus.

`ConnectionStack(props: ConnectionStackProps)`. Defaults: `defaultValue = []`, `className = ""`.

```ts
export interface ConnectionStackProps extends Omit<ComponentProps<"ul">, "children" | "defaultValue" | "onChange"> {
  /** The apps, top card first. Three to six read well. */
  items: ConnectionStackItem[];
  /** The ids of the connected apps, when you control them, e.g. ["inbox", "diary"]. */
  value?: string[];
  /** The ids connected at first, uncontrolled. */
  defaultValue?: string[];
  /** Called with the connected ids after a press connects or disconnects one. */
  onValueChange?: (connected: string[]) => void;
  /** Takes over the Connect button, e.g. to open an Access request first. Add the id to `value` once access is given. */
  onConnect?: (id: string) => void;
  /** Replaces the words it writes, e.g. `{ connect: "Verbinden", connected: "An" }`. */
  labels?: Partial<ConnectionStackLabels>;
}
```

### Also exported

```ts
/** Every word Connection stack writes itself. `{name}` is filled in. */
const connectionStackLabels = {
  /** The button while the app is off. Screen readers hear the app's name after it. */
  connect: "Connect",
  /** The button while the app is connected. */
  connected: "On",
  /** Read after "On", to say what a press does. */
  disconnect: "disconnect {name}",
}
```

### Types

```ts
export interface ConnectionStackItem {
  /** Unique key, and what `value` holds while the app is connected, e.g. "stock". */
  id: string;
  /** The app's name, e.g. "Stock". */
  name: string;
  /** What it may do, or that it is not connected yet, e.g. "Count and reorder". */
  description?: string;
  /** A 20 px glyph or the app's logo. */
  icon?: ReactNode;
  /** The card's colour, any CSS colour, e.g. "oklch(0.84 0.15 85)". It is the same in Light and Dark. */
  color: string;
  /** The text on it: "dark" (default) for a light or bright colour, "light" for a deep one. Keep 4.5:1. */
  ink?: "dark" | "light";
  /** Greys its button out, e.g. while an admin has to approve the app. */
  disabled?: boolean;
}

export type ConnectionStackLabels = typeof connectionStackLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/connection-stack. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/connection-stack.tsx`.
