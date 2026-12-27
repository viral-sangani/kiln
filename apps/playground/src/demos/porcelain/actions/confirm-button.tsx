"use client";

import { ConfirmButton } from "@kilnui/react/porcelain";
import { Trash2 } from "lucide-react";
import { useState } from "react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const PLAN = ["Mon · Shakshuka", "Tue · Miso aubergine", "Thu · Brown butter gnocchi"];

export default function ConfirmButtonDemo() {
  const [plan, setPlan] = useState(PLAN);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <ul aria-label="This week" className="flex flex-col gap-1">
        {plan.map((meal) => (
          <li key={meal} className="flex h-11 items-center justify-between rounded-control bg-panel ps-3 pe-1 text-body text-ink shadow-control">
            {meal}
            <ConfirmButton compact label={`Remove ${meal}`} prompt="Remove?" confirmLabel="Remove" pendingLabel="Removing" doneLabel="Removed" onConfirm={() => wait(600).then(() => setPlan((all) => all.filter((m) => m !== meal)))} />
          </li>
        ))}
        {plan.length === 0 && <li className="text-label text-ink-muted">Nothing planned this week.</li>}
      </ul>
      <div className="flex flex-col items-start gap-2 border-t border-line pt-4">
        <ConfirmButton label="Delete collection" icon={<Trash2 />} prompt="Delete Sunday lunches?" onConfirm={() => wait(1200)} onUndo={() => wait(600)} />
        <ConfirmButton label="Leave shared kitchen" prompt="Leave the Duarte family kitchen?" confirmLabel="Leave" pendingLabel="Leaving" doneLabel="Left" confirmMode="countdown" tone="neutral" />
      </div>
    </div>
  );
}
