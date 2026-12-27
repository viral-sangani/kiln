"use client";

import { Checkbox, ClickBurst } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Click burst: tonight's observing list, where ticking off an object you have seen gives a small burst. */
const TARGETS = [
  { id: "m42", label: "Orion Nebula (M42)" },
  { id: "jupiter", label: "Jupiter and its four moons" },
  { id: "m45", label: "The Pleiades (M45)" },
  { id: "m31", label: "Andromeda Galaxy (M31)" },
];

export default function ClickBurstDemo() {
  const [seen, setSeen] = useState<Record<string, boolean>>({ m42: true });
  const count = Object.values(seen).filter(Boolean).length;
  return (
    <div className="w-full max-w-xs rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium leading-5 text-ink">Tonight&rsquo;s list</p>
      <p className="mb-3 text-label leading-5 text-ink-muted">
        {count} of {TARGETS.length} seen
      </p>
      <ul className="flex flex-col gap-2.5">
        {TARGETS.map((target) => (
          <li key={target.id}>
            {/* It bursts when an object is ticked, not when it is unticked. */}
            <ClickBurst enabled={!seen[target.id]}>
              <Checkbox label={target.label} checked={seen[target.id] ?? false} onCheckedChange={(next) => setSeen((current) => ({ ...current, [target.id]: next }))} />
            </ClickBurst>
          </li>
        ))}
      </ul>
    </div>
  );
}
