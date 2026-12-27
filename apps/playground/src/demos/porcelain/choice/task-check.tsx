"use client";

import { TaskCheck } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Task check: the week before a hut-to-hut walk, ticked off one by one. */
const LAUNCH_TASKS = [
  { id: "t1", label: "Break in the new boots", detail: "Two long walks done", done: true },
  { id: "t2", label: "Download the offline maps", detail: "Stages 1 to 11, about 2 GB" },
  { id: "t3", label: "Confirm the bed at Rifugio Bonatti", detail: "Night 4 · pay the deposit by Friday" },
];

export default function TaskCheckDemo() {
  const [done, setDone] = useState<Record<string, boolean>>(Object.fromEntries(LAUNCH_TASKS.map((task) => [task.id, Boolean(task.done)])));
  const left = LAUNCH_TASKS.filter((task) => !done[task.id]).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-body font-medium leading-5 text-ink">Before the walk</p>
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
