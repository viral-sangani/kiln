"use client";

import { NumberInput } from "@kilnui/react/porcelain";
import { useState } from "react";

const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

const HOURLY = 48;

/* A repair ticket at the counter: hours of labour, and the parts going on the bike. */
const PARTS = [
  { id: "chain", name: "11-speed chain", price: 34.5 },
  { id: "pads", name: "Disc brake pads, pair", price: 18 },
  { id: "tube", name: "Inner tube 700×28c", price: 7.9 },
];

export default function NumberInputDemo() {
  const [hours, setHours] = useState<number | null>(1.5);
  const [qty, setQty] = useState<Record<string, number>>({ chain: 1, pads: 2, tube: 1 });
  const lines = PARTS.filter((part) => qty[part.id] > 0);
  const total = (hours ?? 0) * HOURLY + lines.reduce((sum, part) => sum + part.price * qty[part.id], 0);
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <NumberInput
        label="Labour"
        variant="end"
        value={hours}
        onValueChange={setHours}
        min={0}
        max={12}
        step={0.5}
        unit="h"
        hint={`${eur.format(HOURLY)} an hour`}
      />
      <ul className="flex flex-col divide-y divide-line">
        {lines.map((part) => (
          <li key={part.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 truncate text-body text-ink">{part.name}</span>
            <NumberInput
              variant="pill"
              size="sm"
              min={1}
              max={10}
              value={qty[part.id]}
              onValueChange={(n) => setQty((q) => ({ ...q, [part.id]: n ?? 1 }))}
              onRemove={() => setQty((q) => ({ ...q, [part.id]: 0 }))}
              aria-label={`Quantity, ${part.name}`}
            />
            <span className="w-16 shrink-0 text-end text-body tabular-nums text-ink">{eur.format(part.price * qty[part.id])}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <span className="text-label text-ink-muted">Estimate</span>
        <span className="text-body font-medium tabular-nums text-ink">{eur.format(total)}</span>
      </p>
    </div>
  );
}
