# Todo list

Liquid Glass theme · AI agents · recipe · ported from beUI (MIT)

An agent's plan as a checklist whose tasks move from to do to in progress to done, with a running count.

```tsx
import { TodoList } from "@kilnui/react/glass";
```

Search words: task list, agent plan, checklist, progress steps, plan of action, to-do, task tracker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, TodoList, type TodoListItem } from "@kilnui/react/glass";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";

/* A coding agent's plan for a library catalogue's holds bug. Step through it to see tasks start, finish and get
   skipped; once everything is done the list folds away. */
const PLAN: { id: string; title: string; skip?: string }[] = [
  { id: "repro", title: "Reproduce #1184 with a failing test" },
  { id: "queue", title: "Let any branch fill a hold" },
  { id: "route", title: "Route the copy to the pickup branch" },
  { id: "notice", title: "Send an \u201con its way\u201d notice instead of \u201cready\u201d" },
  { id: "staff", title: "Show in-transit holds on the staff screen", skip: "Already listed under Transfers; no change needed." },
  { id: "backfill", title: "Write a migration for the holds skipped since October" },
  { id: "tests", title: "Run the full test suite" },
];

/** The plan after `step` tasks: those are finished (or skipped), the next one is in progress, the rest wait. */
const planAt = (step: number): TodoListItem[] =>
  PLAN.map(({ id, title, skip }, i) => ({
    id,
    title,
    status: i < step ? (skip ? "skipped" : "done") : i === step ? "in-progress" : "pending",
    detail: skip && i < step ? skip : undefined,
  }));

export default function TodoListDemo() {
  const [step, setStep] = useState(2);
  const finished = step >= PLAN.length;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <TodoList title="Fix skipped holds" items={planAt(step)} maxHeight={400} />
      <Button size="sm" variant="secondary" leadingIcon={finished ? <RotateCcw /> : undefined} trailingIcon={finished ? undefined : <ArrowRight />} onClick={() => setStep(finished ? 0 : step + 1)}>
        {finished ? "Start over" : "Next task"}
      </Button>
    </div>
  );
}
```

## API

### TodoList

`TodoList(props: TodoListProps)`. Defaults: `title = "Plan"`, `defaultOpen = true`, `collapseOnComplete = true`, `maxHeight = 280`, `` progressLabel = (done, total) => `${done} of ${total} done` ``, `emptyLabel = "No tasks yet"`, `className = ""`.

```ts
export interface TodoListProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The plan, in order. Update each item's status as the agent works. */
  items: TodoListItem[];
  /** The header, e.g. "Plan" or "To-dos". */
  title?: string;
  /** Whether the list is open (controlled). */
  open?: boolean;
  /** Whether the list starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the list opens or closes, from the header or when the plan finishes. */
  onOpenChange?: (open: boolean) => void;
  /** Fold the list once nothing is left to do. It opens again if a new item arrives. */
  collapseOnComplete?: boolean;
  /** Scroll the list past this height, in px, e.g. 280. */
  maxHeight?: number;
  /** Status words for screen readers, e.g. `{ skipped: "Not needed" }`. English by default. */
  statusLabels?: Partial<Record<TodoListItemStatus, string>>;
  /** The count for screen readers and announcements, e.g. `(done, total) => done + " of " + total + " finished"`. */
  progressLabel?: (done: number, total: number) => string;
  /** Shown when there are no items yet. */
  emptyLabel?: string;
  /** The other words it writes itself, to translate them, e.g. `{ itemFinished: "{item}: {status}" }`. */
  labels?: Partial<TodoListLabels>;
}
```

### Types

```ts
export type TodoListItemStatus = "pending" | "in-progress" | "done" | "skipped";

export interface TodoListItem {
  /** A stable key for the item. */
  id: string;
  /** The task, e.g. "Write the migration". Struck through once done. */
  title: string;
  /** Default "pending". */
  status?: TodoListItemStatus;
  /** 0 to 100 while in progress: the ring fills to it. Leave it out and a partial ring turns. */
  progress?: number;
  /** Small text at the end of the row, e.g. "2 files" or "12s". */
  detail?: ReactNode;
}

/** The words Todo list writes itself, besides `statusLabels`, `progressLabel` and `emptyLabel`. */
export interface TodoListLabels {
  /** Announced when an item finishes; `{status}` is its status word, `{item}` its title: "{status}: {item}". */
  itemFinished: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/todo-list. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/todo-list.tsx`.
