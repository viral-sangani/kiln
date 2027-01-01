# Action log

Liquid Glass theme · AI agents · recipe · original Kiln work

What an assistant did on your behalf, newest first, with Undo on what can still be taken back.

```tsx
import { ActionLog } from "@kilnui/react/glass";
```

Search words: activity log, undo, audit log, history, agent history, done today, recent actions, activity list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ActionLog, type ActionLogItem } from "@kilnui/react/glass";
import { CalendarDays, Inbox, Receipt, Sprout } from "lucide-react";

/* A plant shop assistant's morning. The newest two can still be taken back. */
const LOG: ActionLogItem[] = [
  { id: "pay-fernhill", title: "Paid Fernhill Nursery $312.50", detail: "Till · just now", icon: <Receipt />, color: "oklch(0.72 0.18 42)", undoable: true },
  { id: "move-visit", title: "Moved the Okafor visit to Friday", detail: "Diary · 9:40 AM", icon: <CalendarDays />, color: "oklch(0.86 0.15 92)", undoable: true },
  { id: "replies", title: "Drafted 6 replies", detail: "Inbox · 9:12 AM", icon: <Inbox />, color: "oklch(0.8 0.09 300)" },
  { id: "reorder-peat", title: "Reordered 40 bags of compost", detail: "Stock · 8:55 AM", icon: <Sprout />, color: "oklch(0.34 0.06 155)", ink: "light" },
];

export default function ActionLogDemo() {
  return (
    <div className="w-full max-w-sm rounded-panel-lg bg-panel p-4 shadow-resting">
      <ActionLog items={LOG} aria-label="Done today" />
    </div>
  );
}
```

## API

### ActionLog

A grouped list of finished actions, each with its app's badge, its time, and Undo while it can still be taken back.
An undone row stays, struck through, so the record is never rewritten.

`ActionLog(props: ActionLogProps)`. Defaults: `defaultUndone = []`, `className = ""`.

```ts
export interface ActionLogProps extends Omit<ComponentProps<"div">, "children"> {
  /** What was done, newest first. */
  items: ActionLogItem[];
  /** The ids that were undone, when you control them. */
  undone?: string[];
  /** The ids undone at first, uncontrolled. */
  defaultUndone?: string[];
  /** Called with every undone id after a press on Undo. */
  onUndoneChange?: (undone: string[]) => void;
  /** Called with the id to take back, e.g. (id) => api.revert(id). */
  onUndo?: (id: string) => void;
  /** Names the list for screen readers, e.g. "Done today". */
  "aria-label"?: string;
  /** Replaces its words, e.g. `{ undo: "Rückgängig", undone: "Zurückgenommen" }`. */
  labels?: Partial<ActionLogLabels>;
}
```

### Also exported

```ts
/** Every word Action log writes itself. `{title}` is filled in. */
const actionLogLabels = {
  undo: "Undo",
  undone: "Undone",
  /** Read out after Undo. */
  announce: "Undone: {title}",
  /** Shown when there is nothing in the log. */
  empty: "Nothing yet today",
}
```

### Types

```ts
export interface ActionLogItem {
  /** Unique key, e.g. "reorder-peat". */
  id: string;
  /** What was done, in the past tense, e.g. "Reordered 40 bags of peat". */
  title: string;
  /** When or where, e.g. "9:12 AM" or "Diary · 9:12 AM". */
  detail?: string;
  /** An 18 px glyph on a round badge, e.g. `<Mail />`. */
  icon?: ReactNode;
  /** The badge's colour, any CSS colour, e.g. the app's. Plain ink by default. */
  color?: string;
  /** The glyph on `color`: "dark" (default) for a bright colour, "light" for a deep one. */
  ink?: "dark" | "light";
  /** Offers Undo. Leave it off for what can't be taken back. */
  undoable?: boolean;
  /** Opens the details: the row becomes a button with a chevron. */
  onSelect?: () => void;
}

export type ActionLogLabels = typeof actionLogLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/action-log. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/action-log.tsx`.
