"use client";

import { Checkbox, ClickBurst } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Click burst ────────────────────────────────────────────────────────────────────────────────
const TASKS = [
  { id: "t1", label: "Send the Q3 invoices" },
  { id: "t2", label: "Reply to Juniper Labs" },
  { id: "t3", label: "Book the team offsite" },
];

export default function ClickBurstDemo() {
  const [done, setDone] = useState<Record<string, boolean>>({ t2: true });
  return (
    <ul className="flex flex-col gap-3">
      {TASKS.map((task) => (
        <li key={task.id}>
          {/* Bursts when a task is checked, not when it is unchecked. */}
          <ClickBurst enabled={!done[task.id]}>
            <Checkbox label={task.label} checked={done[task.id] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [task.id]: next }))} />
          </ClickBurst>
        </li>
      ))}
    </ul>
  );
}
