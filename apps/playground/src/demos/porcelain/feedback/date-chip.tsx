"use client";

import { Checkbox, DateChip } from "@kilnui/react/porcelain";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// A fixed "today" for the example, so the page reads the same on the server and in every browser. In an app, leave
// `now` out and the chips follow the viewer's own clock after the page loads.
const TODAY = "2027-03-04";

type Task = { id: string; title: string; due: string; doneAt: string | null };

const TASKS: Task[] = [
  { id: "flour", title: "Order rye flour from the mill", due: "2027-03-05", doneAt: null },
  { id: "list", title: "Print Saturday's baking list", due: "2027-03-12", doneAt: null },
  { id: "hygiene", title: "Renew the food hygiene certificate", due: "2027-03-01", doneAt: null },
  { id: "easter", title: "Post the Easter opening hours", due: "2027-03-02", doneAt: "2027-03-03" },
];

export default function DateChipDemo() {
  const [tasks, setTasks] = useState(TASKS);
  const setDone = (id: string, done: boolean) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, doneAt: done ? TODAY : null } : t)));

  return (
    <div className={panel}>
      <p className="text-body font-medium leading-5 text-ink">This week at the bakery</p>
      <ul className="mt-1 divide-y divide-line">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
            <Checkbox
              size="sm"
              className="min-w-0"
              checked={t.doneAt !== null}
              onCheckedChange={(on) => setDone(t.id, on)}
              label={<span className={t.doneAt ? "text-ink-muted line-through" : undefined}>{t.title}</span>}
            />
            <DateChip date={t.due} doneAt={t.doneAt} now={TODAY} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Market stall licence</span>
        <DateChip variant="pill" size="md" date="2027-04-03" now={TODAY} label="Renews" />
      </div>
    </div>
  );
}
