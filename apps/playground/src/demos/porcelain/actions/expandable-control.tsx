"use client";

import { Button, ExpandableControl, ExpandableControlChip } from "@kilnui/react/porcelain";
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
