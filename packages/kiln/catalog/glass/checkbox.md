# Checkbox

Liquid Glass theme · Choice · primitive · ported from UI Stacks (MIT)

On or off choices, with a dash on a parent box when only some of its items are on.

```tsx
import { Checkbox } from "@kilnui/react/glass";
```

Search words: checkbox, tick box, indeterminate, select all, multi-select, options list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Checkbox, type CheckedState } from "@kilnui/react/glass";
import { useId, useState } from "react";

/* Checkbox: extras on a walking holiday booking; the parent box goes mixed when only some of them are on. */
const ALERTS = [
  { id: "luggage", label: "Luggage transfer", description: "Your bag is waiting at each night's stop." },
  { id: "lunch", label: "Packed lunches" },
  { id: "maps", label: "Printed maps", description: "Posted to you two weeks before you set off." },
];

export default function CheckboxDemo() {
  const titleId = useId();
  const [on, setOn] = useState<Record<string, boolean>>({ luggage: true, lunch: true, maps: false });
  const count = ALERTS.filter((a) => on[a.id]).length;
  const all: CheckedState = count === ALERTS.length ? true : count === 0 ? false : "mixed";
  return (
    <div role="group" aria-labelledby={titleId} className="flex w-full max-w-sm flex-col gap-3">
      <p id={titleId} className="text-body font-medium text-ink">
        Add to the trip
      </p>
      <Checkbox label="All extras" checked={all} onCheckedChange={(next) => setOn(Object.fromEntries(ALERTS.map((a) => [a.id, next])))} />
      <div className="flex flex-col gap-3 ps-6.5">
        {ALERTS.map((a) => (
          <Checkbox
            key={a.id}
            label={a.label}
            description={a.description}
            checked={on[a.id]}
            onCheckedChange={(next) => setOn((prev) => ({ ...prev, [a.id]: next }))}
          />
        ))}
      </div>
      <div className="border-t border-line pt-3">
        <Checkbox size="sm" label="Rescue insurance" description="Included: the huts on this route require it." checked disabled />
      </div>
    </div>
  );
}
```

## API

### Checkbox

A check box with a label. Without `checked` the native input keeps its own state, as a plain `<input
type="checkbox">` does: `register` from react-hook-form, `defaultChecked` and form resets all show. Other input
props (name, value, required, form, onChange) go to the input; className goes to the row.

`Checkbox(props: CheckboxProps)`. Defaults: `defaultChecked = false`, `size = "md"`, `validation = "none"`, `className = ""`.

```ts
export interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "size" | "checked" | "defaultChecked"> {
  /** Controlled state. Leave it out and the browser keeps the state, so form libraries and form resets work. */
  checked?: CheckedState;
  /** Starting state when uncontrolled. */
  defaultChecked?: CheckedState;
  /** Called with the new value. A mixed box always turns on. */
  onCheckedChange?: (checked: boolean) => void;
  /** The box: 16 px for sm, 18 px for md. Either way the whole row is the target. */
  size?: "md" | "sm";
  /** Error turns the box and the description red. */
  validation?: "none" | "error";
  /** Text beside the box that names it. Without one, pass aria-label. */
  label?: ReactNode;
  /** A muted line under the label. */
  description?: ReactNode;
  /** Error message in the description's place. Setting it turns the box red and announces the message. */
  error?: ReactNode;
  /** Class for the row (a label) that holds the box and its text. */
  className?: string;
}
```

### Types

```ts
/** `"mixed"` draws a dash: some of the items it controls are on. */
export type CheckedState = boolean | "mixed";
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/checkbox. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/checkbox.tsx`.
