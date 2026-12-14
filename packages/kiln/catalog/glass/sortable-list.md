# Sortable list

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

A list people can put in their own order by dragging or with the keyboard, and remove rows from.

```tsx
import { SortableList } from "@kiln/ui/glass";
```

Search words: drag and drop, reorder, sortable, draggable list, priority list, dnd.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, SortableList, type SortableListItem } from "@kiln/ui/glass";
import { BadgeCheck, FileText, Handshake, Inbox, Trophy } from "lucide-react";
import { useState } from "react";

// ─── Sortable list ──────────────────────────────────────────────────────────────────────────────
const DEALS: Record<string, number> = { lead: 24, qualified: 16, proposal: 9, negotiation: 5, won: 3 };

const stageIcon = { size: 18, strokeWidth: 1.5 } as const;

const STAGES: SortableListItem[] = [
  { id: "lead", label: "Lead", description: "New sign-ups and inbound forms", leading: <Inbox {...stageIcon} />, trailing: "24 deals" },
  { id: "qualified", label: "Qualified", description: "Budget and timeline confirmed", leading: <BadgeCheck {...stageIcon} />, trailing: "16 deals" },
  { id: "proposal", label: "Proposal sent", description: "The quote is with the buyer", leading: <FileText {...stageIcon} />, trailing: "9 deals" },
  { id: "negotiation", label: "Negotiation", description: "Terms and redlines", leading: <Handshake {...stageIcon} />, trailing: "5 deals" },
  { id: "won", label: "Closed won", description: "Signed and handed to onboarding", leading: <Trophy {...stageIcon} />, trailing: "3 deals" },
];

export default function SortableListDemo() {
  const [stages, setStages] = useState(STAGES);
  const [removed, setRemoved] = useState<{ item: SortableListItem; index: number } | null>(null);
  const deals = stages.reduce((sum, s) => sum + DEALS[s.id], 0);

  const undo = () => {
    if (!removed) return;
    setStages((now) => [...now.slice(0, removed.index), removed.item, ...now.slice(removed.index)]);
    setRemoved(null);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <p className="text-body font-medium leading-5 text-ink">Pipeline stages</p>
        <p className="text-label leading-5 tabular-nums text-ink-muted">
          {deals} deals in {stages.length} {stages.length === 1 ? "stage" : "stages"}
        </p>
      </div>
      <SortableList
        aria-label="Pipeline stages"
        items={stages}
        onItemsChange={setStages}
        removable
        // `stages` is still the list from before the removal here, so the index is where the row stood.
        onRemove={(item) => setRemoved({ item, index: stages.findIndex((s) => s.id === item.id) })}
        numbered
      />
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p role="status" className="text-label leading-5 text-ink-muted">
          {removed ? `Removed ${removed.item.textValue ?? String(removed.item.label)}.` : "Drag a handle, or focus it and press Space to move a stage."}
        </p>
        {removed ? (
          <Button size="xs" variant="secondary" onClick={undo}>
            Undo
          </Button>
        ) : (
          stages.length < STAGES.length && (
            <Button size="xs" variant="ghost" onClick={() => setStages(STAGES)}>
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

`SortableList(props: SortableListProps)`. Defaults: `defaultItems = []`, `removable = false`, `numbered = false`, `size = "md"`, `disabled = false`, `"aria-label" = "Sortable list"`, `className = ""`.

```ts
export interface SortableListProps {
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
  /** Names the list for screen readers, e.g. "Pipeline stages". */
  "aria-label"?: string;
  ref?: Ref<SortableListHandle>;
  className?: string;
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
export interface SortableListHandle {
  lift: (id: string) => void;
  /** Moves the lifted row by this many places (−1 is up). */
  move: (by: number) => void;
  drop: () => void;
  /** Puts the lifted row back where it started. */
  cancel: () => void;
}

export type SortableListSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/sortable-list.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/sortable-list` in the playground.
