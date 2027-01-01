# Action bar

Liquid Glass theme · Actions · recipe · original Kiln work

A dark pill that states one live fact, like four apps being open, with the one button that changes it.

```tsx
import { ActionBar } from "@kilnui/react/glass";
```

Search words: bottom bar, sticky action, floating bar, status bar, lock all, contextual bar, snackbar action, persistent banner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ActionBar } from "@kilnui/react/glass";
import { Lock, LockOpen, Pause, Play, Truck } from "lucide-react";
import { useState } from "react";

/* Two bars from a plant shop's phone app: the apps its assistant can reach, and a delivery that is on the road. */
export default function ActionBarDemo() {
  const [locked, setLocked] = useState(false);
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ActionBar
        title={locked ? "Every app is locked" : "4 apps open"}
        description={locked ? undefined : "They lock at 8 PM"}
        action={{ label: locked ? "Unlock" : "Lock all", icon: locked ? <LockOpen /> : <Lock />, onClick: () => setLocked(!locked) }}
      />
      <ActionBar
        icon={<Truck />}
        title={paused ? "Updates paused" : "Van is 12 minutes away"}
        description="Order 1184, two ficus trees"
        action={{ label: paused ? "Resume" : "Pause", icon: paused ? <Play /> : <Pause />, onClick: () => setPaused(!paused) }}
      />
    </div>
  );
}
```

## API

### ActionBar

A bar for the foot of a screen or a card: what is going on, and the one button that changes it, such as locking,
pausing or finishing. It stays dark in both modes, so it reads as the last word on the page. Changed text swaps in
place.

`ActionBar(props: ActionBarProps)`. Defaults: `className = ""`.

```ts
export interface ActionBarProps extends Omit<ComponentProps<"div">, "title" | "children" | "role"> {
  /** The fact, e.g. "4 apps are open". It also names the bar. A new one is read out. */
  title: string;
  /** A quieter line under it, e.g. "They close at midnight". */
  description?: string;
  /** A 20 px glyph or a small visual before the text. */
  icon?: ReactNode;
  /** The one thing to do about it. */
  action?: ActionBarAction;
}
```

### Types

```ts
export interface ActionBarAction {
  /** The button's words, e.g. "Lock all". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Lock />`. */
  icon?: ReactNode;
  /** Called when it is pressed. */
  onClick?: () => void;
  /** Greys it out and ignores presses. */
  disabled?: boolean;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/action-bar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/action-bar.tsx`.
