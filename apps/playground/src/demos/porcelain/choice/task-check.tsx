"use client";

import { TaskCheck } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Task check ─────────────────────────────────────────────────────────────────────────────────
const LAUNCH_TASKS = [
  { id: "t1", label: "Write the release notes", detail: "Due today", done: true },
  { id: "t2", label: "Record the walkthrough video", detail: "Ana is editing the second cut" },
  { id: "t3", label: "Schedule the announcement email", detail: "Tuesday, 9:00" },
];

export default function TaskCheckDemo() {
  const [done, setDone] = useState<Record<string, boolean>>(Object.fromEntries(LAUNCH_TASKS.map((task) => [task.id, Boolean(task.done)])));
  const left = LAUNCH_TASKS.filter((task) => !done[task.id]).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-body font-medium leading-5 text-ink">Launch checklist</p>
        <span className="text-caption leading-4 tabular-nums text-ink-muted">{left === 0 ? "All done" : `${left} left`}</span>
      </div>
      <div className="flex flex-col gap-1">
        {LAUNCH_TASKS.map((task) => (
          <TaskCheck key={task.id} checked={done[task.id] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [task.id]: next }))} description={task.detail}>
            {task.label}
          </TaskCheck>
        ))}
      </div>
    </div>
  );
}
