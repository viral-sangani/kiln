# Expandable control

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A filter chip that grows to show its label while on, like Vegetarian, and a chip that reveals remove.

```tsx
import { ExpandableControl, ExpandableControlChip } from "@kilnui/react/glass";
```

Search words: expanding button, removable chip, tag chip, icon toggle, reveal label, dismissible tag.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, ExpandableControl, ExpandableControlChip } from "@kilnui/react/glass";
import { Clock, Leaf, Wheat, X } from "lucide-react";
import { useState } from "react";

const INGREDIENTS = ["Chickpeas", "Spinach", "Feta", "Lemon"];

export default function ExpandableControlDemo() {
  const [have, setHave] = useState(INGREDIENTS);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-panel bg-panel p-4 shadow-resting">
      <div role="group" aria-label="Filters" className="flex flex-wrap items-center gap-2">
        <ExpandableControl icon={<Leaf />} label="Vegetarian" defaultPressed />
        <ExpandableControl icon={<Wheat />} label="Gluten-free" />
        <ExpandableControl icon={<Clock />} label="Under 30 min" />
      </div>
      <div>
        <p className="mb-2 text-label text-ink-muted">What you have</p>
        <div className="flex flex-wrap items-center gap-2">
          {have.map((item) => (
            <ExpandableControlChip key={item} label={item} actionIcon={<X />} actionLabel={`Remove ${item}`} onAction={() => setHave((all) => all.filter((t) => t !== item))} />
          ))}
          {have.length === 0 && (
            <Button size="sm" variant="ghost" onClick={() => setHave(INGREDIENTS)}>
              Put them back
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
```

## API

### ExpandableControl

A round icon toggle that grows to show its label while it is on, e.g. notifications on and off, so a toolbar stays
compact until something is switched on. The label is always its name; aria-pressed carries the state.

`ExpandableControl(props: ExpandableControlProps)`. Defaults: `defaultPressed = false`, `type = "button"`, `className = ""`.

```ts
export interface ExpandableControlProps extends Native {
  /** Always shown, e.g. <Bell />. Sized for you. */
  icon: ReactNode;
  /** Revealed beside the icon while on, and always the name, e.g. "Notifications". */
  label: string;
  /** Controlled on state, e.g. pressed={notify}. */
  pressed?: boolean;
  /** Starting on state when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state, e.g. setNotify. */
  onPressedChange?: (pressed: boolean) => void;
}
```

### ExpandableControlChip

A chip whose press reveals one action beside its text, such as removing a tag or editing a filter, so a row of
chips stays clean until one is chosen. The chip reports aria-expanded for the action it reveals.

`ExpandableControlChip(props: ExpandableControlChipProps)`. Defaults: `collapseOnAction = true`, `defaultExpanded = false`, `disabled = false`, `className = ""`.

```ts
export interface ExpandableControlChipProps extends Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The chip's text; pressing it reveals the action, e.g. "React". */
  label: string;
  /** The revealed action's icon, e.g. <X />. */
  actionIcon: ReactNode;
  /** Names the revealed action, e.g. "Remove React". */
  actionLabel: string;
  /** Runs when the revealed action is pressed, e.g. () => removeTag("react"). */
  onAction?: () => void;
  /** Hides the action again and puts focus back on the chip once it runs. */
  collapseOnAction?: boolean;
  /** Controlled revealed state. */
  expanded?: boolean;
  /** Starting revealed state when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called with the new revealed state, e.g. setOpen. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Disables the chip and its action. */
  disabled?: boolean;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/expandable-control. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/expandable-control.tsx`.
