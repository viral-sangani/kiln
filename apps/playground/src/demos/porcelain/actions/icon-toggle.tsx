"use client";

import { useState } from "react";
import { IconToggle } from "@kilnui/react/porcelain";
import { Circle, CircleCheck } from "lucide-react";

const SHOPPING = [
  { id: "butter", item: "Unsalted butter, 125 g" },
  { id: "lemons", item: "Unwaxed lemons, 4" },
  { id: "eggs", item: "Free-range eggs, 6" },
];

export default function IconToggleDemo() {
  const [saved, setSaved] = useState(false);
  const [bought, setBought] = useState<Record<string, boolean>>({ eggs: true });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <article className="flex items-start justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <div className="min-w-0">
          <h3 className="text-title-sm font-semibold leading-6 text-ink">Lemon tart</h3>
          <p className="text-caption text-ink-muted">1 h 20 min · serves 8</p>
        </div>
        <IconToggle icon="bookmark" showLabel size="sm" pressed={saved} onPressedChange={setSaved} aria-label="Save Lemon tart" />
      </article>

      <div className="flex items-center justify-between gap-3 rounded-panel bg-panel px-4 py-2.5 shadow-resting">
        <span className="text-body font-medium tabular-nums leading-5 text-ink">Oven timer 14:30</span>
        <div className="flex items-center gap-1">
          <IconToggle icon="mute" variant="ghost" size="sm" aria-label="Mute timer alarm" />
          <IconToggle icon="lock" variant="ghost" size="sm" aria-label="Keep screen awake" />
          <IconToggle icon="pin" variant="ghost" size="sm" aria-label="Pin timer on top" />
        </div>
      </div>

      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {SHOPPING.map(({ id, item }) => (
          <li key={id} className="flex items-center gap-2 py-1.5 ps-1.5 pe-4">
            <IconToggle
              icon={{ off: <Circle />, on: <CircleCheck /> }}
              variant="ghost"
              size="sm"
              aria-label={`Bought ${item}`}
              pressed={bought[id] ?? false}
              onPressedChange={(next) => setBought((current) => ({ ...current, [id]: next }))}
            />
            <span className={`text-body leading-5 ${bought[id] ? "text-ink-muted line-through" : "text-ink"}`}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
