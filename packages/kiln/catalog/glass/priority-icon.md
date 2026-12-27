# Priority icon

Liquid Glass theme · Feedback · component · ported from UI Stacks (MIT)

A compact glyph for an issue's priority whose bars rise and fall as the level changes.

```tsx
import { PriorityIcon } from "@kilnui/react/glass";
```

Search words: priority, urgency, issue priority, signal bars, triage.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, PRIORITIES, PRIORITY_LABELS, PriorityIcon, type Priority } from "@kilnui/react/glass";
import { useId, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Priority icon ──────────────────────────────────────────────────────────────────────────────
const OTHER_ISSUES: { key: string; title: string; priority: Priority }[] = [
  { key: "KLN-138", title: "Card payments fail at the bank verification step", priority: "urgent" },
  { key: "KLN-151", title: "Add a CSV export to the revenue report", priority: "medium" },
  { key: "KLN-157", title: "Tidy the empty state copy in Settings", priority: "low" },
];

export default function PriorityIconDemo() {
  const [priority, setPriority] = useState<Priority>("high");
  const captionId = useId();
  return (
    <div className={panel}>
      <ul className="flex flex-col gap-1">
        <li className="flex items-center gap-2.5 rounded-control bg-inset px-3 py-2">
          <PriorityIcon priority={priority} />
          <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">KLN-142</span>
          <span className="min-w-0 truncate text-body leading-5 text-ink">Checkout button overlaps the footer on phones</span>
        </li>
        {OTHER_ISSUES.map((issue) => (
          <li key={issue.key} className="flex items-center gap-2.5 px-3 py-2">
            <PriorityIcon priority={issue.priority} />
            <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">{issue.key}</span>
            <span className="min-w-0 truncate text-body leading-5 text-ink">{issue.title}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-line pt-3">
        <p id={captionId} className="text-caption leading-4 text-ink-muted">
          Set priority for KLN-142
        </p>
        <div role="group" aria-labelledby={captionId} className="mt-2 flex flex-wrap gap-1">
          {PRIORITIES.map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === priority ? "secondary" : "ghost"}
              aria-pressed={p === priority}
              leadingIcon={<PriorityIcon priority={p} label={null} />}
              onClick={() => setPriority(p)}
            >
              {PRIORITY_LABELS[p]}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
```

## API

### PriorityIcon

`PriorityIcon(props: PriorityIconProps)`. Defaults: `priority = "none"`, `size = 16`, `className = ""`.

```ts
export interface PriorityIconProps extends Omit<ComponentProps<"svg">, "children"> {
  priority?: Priority;
  /** 16 in rows, cards and menus; 14 inside dense pills and chips. */
  size?: PriorityIconSize;
  /**
   * The accessible name and hover tooltip: "Priority: High" by default, "No priority" for none. Pass `null` when a
   * visible label already says it; the glyph is then hidden from assistive tech.
   */
  label?: string | null;
  /** The words it writes itself, to translate them, e.g. `{ high: "Hoch", name: "Priorität: {priority}" }`. */
  labels?: Partial<PriorityIconLabels>;
}
```

### Also exported

```ts
/** Highest first, the order of a Set priority menu. */
const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low", "none"]

const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "No priority",
}
```

### Types

```ts
export type Priority = "none" | "low" | "medium" | "high" | "urgent";

export type PriorityIconSize = 14 | 16;

/** Every word Priority icon writes itself. */
export interface PriorityIconLabels {
  /** The urgent level: "Urgent". */
  urgent: string;
  /** The high level: "High". */
  high: string;
  /** The medium level: "Medium". */
  medium: string;
  /** The low level: "Low". */
  low: string;
  /** The name with no priority: "No priority". */
  none: string;
  /** The name for a level; `{priority}` is the level's word: "Priority: {priority}". */
  name: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/priority-icon. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/priority-icon.tsx`.
