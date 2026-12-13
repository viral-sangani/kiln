/* The same scene as Kiln's date-chip demo, built from the UI Stacks original. */
import { Checkbox } from "../components/choice/checkbox";
import { DateChip } from "../components/feedback/date-chip";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-[20px] bg-surface shadow-[var(--shadow-card)]";

const panel = `${card} p-4`;

// ─── Date chip ──────────────────────────────────────────────────────────────────────────────────
/** Local midnight `n` days from today, so the chips always read the same relative to the viewer's clock. */
function daysFromToday(n: number) {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

type Task = { id: string; title: string; due: Date; doneAt: Date | null };

export default function DateChipDemo() {
  const [tasks, setTasks] = useState<Task[]>(() => [
    { id: "invoices", title: "Send Q4 invoices to Halden Studio", due: daysFromToday(9), doneAt: null },
    { id: "emails", title: "Review the onboarding emails", due: daysFromToday(1), doneAt: null },
    { id: "certificate", title: "Renew the payments certificate", due: daysFromToday(-3), doneAt: null },
    { id: "notes", title: "Publish the release notes", due: daysFromToday(-2), doneAt: daysFromToday(-1) },
  ]);
  const [renewal] = useState(() => daysFromToday(30));
  const setDone = (id: string, done: boolean) =>
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, doneAt: done ? new Date() : null } : t)));

  return (
    <div className={panel}>
      <p className="text-[14px] font-medium leading-5 text-fg">Your tasks</p>
      <ul className="mt-1 divide-y divide-border">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
            <Checkbox
              size="sm"
              className="min-w-0"
              checked={t.doneAt !== null}
              onCheckedChange={(on) => setDone(t.id, on)}
              label={<span className={t.doneAt ? "text-fg-muted line-through" : undefined}>{t.title}</span>}
            />
            <DateChip date={t.due} doneAt={t.doneAt} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        <span className="text-[13px] leading-5 text-fg-muted">Contract renewal</span>
        <DateChip variant="pill" size="md" date={renewal} label="Renews" />
      </div>
    </div>
  );
}
