"use client";

import { Button, SortableList, type SortableListItem } from "@kiln/ui/porcelain";
import { Flame, Flower2, Leaf, Scissors, Sprout } from "lucide-react";
import { useState } from "react";

// ─── Sortable list: what the propagation house sows first this week ────────────────────────────
const TRAYS: Record<string, number> = { peppers: 6, tomatoes: 14, foxgloves: 4, salvia: 9, sweetpeas: 8 };

const cropIcon = { size: 18, strokeWidth: 1.5 } as const;

const CROPS: SortableListItem[] = [
  { id: "peppers", label: "Jimmy Nardello peppers", description: "Slow to sprout; heat mat at 26 °C", leading: <Flame {...cropIcon} />, trailing: "6 trays" },
  { id: "tomatoes", label: "Tomatoes, five varieties", description: "For the May plant sale", leading: <Sprout {...cropIcon} />, trailing: "14 trays" },
  { id: "foxgloves", label: "Foxgloves", description: "Dust-fine seed, sown on the surface", leading: <Flower2 {...cropIcon} />, trailing: "4 trays" },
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
