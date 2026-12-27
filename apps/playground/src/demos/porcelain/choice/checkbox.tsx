"use client";

import { Checkbox, type CheckedState } from "@kilnui/react/porcelain";
import { useId, useState } from "react";

/* Checkbox: extras on a walking holiday booking; the parent box goes mixed when only some of them are on. */
const ALERTS = [
  { id: "luggage", label: "Luggage transfer", description: "Your bag is waiting at each night's stop." },
  { id: "lunch", label: "Packed lunches" },
  { id: "maps", label: "Printed maps", description: "Posted to you two weeks before you set off." },
];

export default function CheckboxDemo() {
  const titleId = useId();
  const [on, setOn] = useState<Record<string, boolean>>({ luggage: true, lunch: true, maps: false });
  const count = ALERTS.filter((a) => on[a.id]).length;
  const all: CheckedState = count === ALERTS.length ? true : count === 0 ? false : "mixed";
  return (
    <div role="group" aria-labelledby={titleId} className="flex w-full max-w-sm flex-col gap-3">
      <p id={titleId} className="text-body font-medium text-ink">
        Add to the trip
      </p>
      <Checkbox label="All extras" checked={all} onCheckedChange={(next) => setOn(Object.fromEntries(ALERTS.map((a) => [a.id, next])))} />
      <div className="flex flex-col gap-3 ps-6.5">
        {ALERTS.map((a) => (
          <Checkbox
            key={a.id}
            label={a.label}
            description={a.description}
            checked={on[a.id]}
            onCheckedChange={(next) => setOn((prev) => ({ ...prev, [a.id]: next }))}
          />
        ))}
      </div>
      <div className="border-t border-line pt-3">
        <Checkbox size="sm" label="Rescue insurance" description="Included: the huts on this route require it." checked disabled />
      </div>
    </div>
  );
}
