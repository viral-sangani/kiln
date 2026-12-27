# Sortable list

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

A list people can put in their own order by dragging or with the keyboard, and remove rows from.

```tsx
import { SortableList } from "@kilnui/react/glass";
```

Search words: drag and drop, reorder, sortable, draggable list, priority list, dnd.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, SortableList, type SortableListItem } from "@kilnui/react/glass";
import { Flame, Flower2, Leaf, Scissors, Sprout } from "lucide-react";
import { useState } from "react";

// ─── Sortable list: what the propagation house sows first this week ────────────────────────────
const TRAYS: Record<string, number> = { peppers: 6, tomatoes: 14, foxgloves: 4, salvia: 9, sweetpeas: 8 };

const cropIcon = { size: 18, strokeWidth: 1.5 } as const;

const CROPS: SortableListItem[] = [
  { id: "peppers", label: "Jimmy Nardello peppers", description: "Slow to sprout; heat mat at 26 °C", leading: <Flame {...cropIcon} />, trailing: "6 trays" },
  { id: "tomatoes", label: "Tomatoes, five varieties", description: "For the May plant sale", leading: <Sprout {...cropIcon} />, trailing: "14 trays" },
  { id: "foxgloves", label: "Foxgloves", description: "Fine seed, sown on top", leading: <Flower2 {...cropIcon} />, trailing: "4 trays" },
  { id: "salvia", label: "Salvia ‘Caradonna’", description: "Cuttings, not seed: bench 6", leading: <Scissors {...cropIcon} />, trailing: "9 trays" },
  { id: "sweetpeas", label: "Sweet peas", description: "Root trainers, cold frame", leading: <Leaf {...cropIcon} />, trailing: "8 trays" },
];

export default function SortableListDemo() {
  const [stages, setStages] = useState(CROPS);
  const [removed, setRemoved] = useState<{ item: SortableListItem; index: number } | null>(null);
  const trays = stages.reduce((sum, s) => sum + TRAYS[s.id], 0);

  const undo = () => {
    if (!removed) return;
    setStages((now) => [...now.slice(0, removed.index), removed.item, ...now.slice(removed.index)]);
    setRemoved(null);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <p className="text-body font-medium leading-5 text-ink">Sowing order, week 9</p>
        <p className="text-label leading-5 tabular-nums text-ink-muted">
          {trays} trays, {stages.length} {stages.length === 1 ? "crop" : "crops"}
        </p>
      </div>
      <SortableList
        aria-label="Sowing order"
        items={stages}
        onItemsChange={setStages}
        removable
        // `stages` is still the list from before the removal here, so the index is where the row stood.
        onRemove={(item) => setRemoved({ item, index: stages.findIndex((s) => s.id === item.id) })}
        numbered
      />
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p role="status" className="text-label leading-5 text-ink-muted">
          {removed ? `Removed ${removed.item.textValue ?? String(removed.item.label)}.` : "Drag a handle, or focus it and press Space to move a crop."}
        </p>
        {removed ? (
          <Button size="xs" variant="secondary" onClick={undo}>
            Undo
          </Button>
        ) : (
          stages.length < CROPS.length && (
            <Button size="xs" variant="ghost" onClick={() => setStages(CROPS)}>
              Reset
            </Button>
          )
        )}
      </div>
    </div>
  );
}
```

## API

### SortableList

`SortableList(props: SortableListProps)`. Defaults: `defaultItems = []`, `removable = false`, `numbered = false`, `size = "md"`, `disabled = false`, `className = ""`.

```ts
export interface SortableListProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  items?: SortableListItem[];
  defaultItems?: SortableListItem[];
  /** Called with the new order after each move, and after a remove. */
  onItemsChange?: (items: SortableListItem[]) => void;
  /** Shows a round remove button on each row. */
  removable?: boolean;
  /** Called with the removed row, after `onItemsChange`. */
  onRemove?: (item: SortableListItem) => void;
  /** Shows each row's position (1, 2, 3…) before it. */
  numbered?: boolean;
  size?: SortableListSize;
  disabled?: boolean;
  /** Names the list for screen readers, e.g. "Sowing order". */
  "aria-label"?: string;
  /** Lift, move, drop and cancel from your own code, e.g. `const list = useRef<SortableListActions>(null)`. */
  actionsRef?: Ref<SortableListActions>;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<SortableListLabels>;
}
```

### Also exported

```ts
/** Every string the list writes or announces. `{item}`, `{position}` and the rest are filled in. */
const sortableListLabels = {
  list: "Sortable list",
  reorder: "Reorder {item}, position {position} of {count}",
  remove: "Remove {item}",
  hint: "Press Space to lift. Arrow keys move the row, Space drops it, Escape cancels.",
  position: "position {position} of {count}",
  lifted: "Lifted {item}, {position}. Arrow keys move it, Space drops it, Escape cancels.",
  dropped: "Dropped {item} at {position}.",
  cancelled: "Cancelled. {item} is back at {position}.",
  removed: "Removed {item}. {count} left.",
  dragging: "Dragging {item}.",
}
```

### Types

```ts
export interface SortableListItem {
  id: string;
  label: ReactNode;
  /** A second, muted line under the label. */
  description?: ReactNode;
  /** An icon, avatar or thumbnail before the label. */
  leading?: ReactNode;
  /** A count, badge or value at the end of the row. */
  trailing?: ReactNode;
  /** Plain text for announcements when `label` is not a string. */
  textValue?: string;
}

/** Drive the list from code, the same way the keyboard does (lift, move, drop). Focus is left where it is. */
export interface SortableListActions {
  lift: (id: string) => void;
  /** Moves the lifted row by this many places (−1 is up). */
  move: (by: number) => void;
  drop: () => void;
  /** Puts the lifted row back where it started. */
  cancel: () => void;
}

export type SortableListSize = "sm" | "md";

export type SortableListLabels = typeof sortableListLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/sortable-list. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/sortable-list.tsx`.
