# Checkbox

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

On or off choices, with a dash on a parent box when only some of its items are on.

```tsx
import { Checkbox } from "@kiln/ui/glass";
```

Search words: checkbox, tick box, indeterminate, select all, multi-select, options list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Checkbox, type CheckedState } from "@kiln/ui/glass";
import { useId, useState } from "react";

/* Checkbox: a parent box that goes mixed when only some of its items are on. */
const ALERTS = [
  { id: "mentions", label: "Mentions and replies", description: "When someone tags you or answers your comment." },
  { id: "assigned", label: "Tasks assigned to me" },
  { id: "digest", label: "Weekly project digest", description: "A Monday recap of what moved last week." },
];

export default function CheckboxDemo() {
  const titleId = useId();
  const [on, setOn] = useState<Record<string, boolean>>({ mentions: true, assigned: true, digest: false });
  const count = ALERTS.filter((a) => on[a.id]).length;
  const all: CheckedState = count === ALERTS.length ? true : count === 0 ? false : "mixed";
  return (
    <div role="group" aria-labelledby={titleId} className="flex w-full max-w-sm flex-col gap-3">
      <p id={titleId} className="text-body font-medium text-ink">
        Email me about
      </p>
      <Checkbox label="All project activity" checked={all} onCheckedChange={(next) => setOn(Object.fromEntries(ALERTS.map((a) => [a.id, next])))} />
      <div className="flex flex-col gap-3 pl-6.5">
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
        <Checkbox size="sm" label="Security alerts" description="Always on. Your workspace admin requires them." checked disabled />
      </div>
    </div>
  );
}
```

## API

### Checkbox

`Checkbox(props: CheckboxProps)`. Defaults: `defaultChecked = false`, `size = "md"`, `validation = "none"`, `className = ""`.

```ts
export interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "size" | "checked" | "defaultChecked"> {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  /** Called with the new value. A mixed box always turns on. */
  onCheckedChange?: (checked: boolean) => void;
  size?: "md" | "sm";
  /** Error turns the box and the description red. */
  validation?: "none" | "error";
  label?: ReactNode;
  description?: ReactNode;
  /** Error message in the description's place. Setting it turns the box red and announces the message. */
  error?: ReactNode;
  className?: string;
}
```

### Types

```ts
/** `"mixed"` draws a dash: some of the items it controls are on. */
export type CheckedState = boolean | "mixed";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/checkbox.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/checkbox` in the playground.
