# Task check

Liquid Glass theme · Choice · component · ported from beUI (MIT)

A round to-do checkbox whose label is struck through with a drawn line when the task is done.

```tsx
import { TaskCheck } from "@kilnui/react/glass";
```

Search words: todo, to-do item, checklist, task list, strikethrough, complete task, checkbox.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { TaskCheck } from "@kilnui/react/glass";
import { useState } from "react";

/* Task check: the week before a hut-to-hut walk, ticked off one by one. */
const LAUNCH_TASKS = [
  { id: "t1", label: "Break in the new boots", detail: "Two long walks done", done: true },
  { id: "t2", label: "Download the offline maps", detail: "Stages 1 to 11, about 2 GB" },
  { id: "t3", label: "Confirm the bed at Rifugio Bonatti", detail: "Night 4 · pay the deposit by Friday" },
];

export default function TaskCheckDemo() {
  const [done, setDone] = useState<Record<string, boolean>>(Object.fromEntries(LAUNCH_TASKS.map((task) => [task.id, Boolean(task.done)])));
  const left = LAUNCH_TASKS.filter((task) => !done[task.id]).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-body font-medium leading-5 text-ink">Before the walk</p>
        <span className="text-caption leading-4 tabular-nums text-ink-muted">{left === 0 ? "All done" : `${left} left`}</span>
      </div>
      <div className="flex flex-col gap-1">
        {LAUNCH_TASKS.map((task) => (
          <TaskCheck key={task.id} checked={done[task.id] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [task.id]: next }))} description={task.detail}>
            {task.label}
          </TaskCheck>
        ))}
      </div>
    </div>
  );
}
```

## API

### TaskCheck

A to-do row. Checking fills the round box, draws the check in and strikes a pen line through the task as the text
dims; unchecking takes the line back right to left and clears the box. It is a native checkbox labelled by the text,
so it works in forms, with react-hook-form's `register`, and with Space. The ref goes to the checkbox.

`TaskCheck(props: TaskCheckProps)`. Defaults: `defaultChecked = false`, `className = ""`.

```ts
export interface TaskCheckProps extends Omit<ComponentProps<"input">, "type" | "checked" | "defaultChecked" | "children" | "className" | "size"> {
  /** Whether the task is done, for controlled use, e.g. `checked={task.done}`. */
  checked?: boolean;
  /** Whether the task starts done when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the next state when the task is checked or unchecked, e.g. `(done) => complete(task.id, done)`. */
  onCheckedChange?: (checked: boolean) => void;
  /** The task, e.g. "Send the invoice to Northwind". It labels the checkbox, is struck through when done and truncates
   *  to one line. */
  children?: ReactNode;
  /** A muted line under the task that is not struck through, e.g. "Due Friday · Finance". */
  description?: ReactNode;
  /** Classes for the row (the label element). */
  className?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/task-check. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/task-check.tsx`.
