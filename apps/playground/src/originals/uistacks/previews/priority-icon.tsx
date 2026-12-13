/* The same scene as Kiln's priority-icon demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { PRIORITIES, PRIORITY_LABELS, PriorityIcon, type Priority } from "../components/feedback/priority-icon";
import { useId, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-[20px] bg-surface shadow-[var(--shadow-card)]";

const panel = `${card} p-4`;

// ─── Priority icon ──────────────────────────────────────────────────────────────────────────────
const OTHER_ISSUES: { key: string; title: string; priority: Priority }[] = [
  { key: "KLN-138", title: "Card payments fail at the bank verification step", priority: "urgent" },
  { key: "KLN-151", title: "Add a CSV export to the revenue report", priority: "medium" },
  { key: "KLN-157", title: "Tidy the empty state copy in Settings", priority: "low" },
];

export default function PriorityIconDemo() {
  const [priority, setPriority] = useState<Priority>("high");
  const captionId = useId();
  return (
    <div className={panel}>
      <ul className="flex flex-col gap-1">
        <li className="flex items-center gap-2.5 rounded-[14px] bg-subtle px-3 py-2">
          <PriorityIcon priority={priority} />
          <span className="shrink-0 text-[12px] leading-4 tabular-nums text-fg-muted">KLN-142</span>
          <span className="min-w-0 truncate text-[14px] leading-5 text-fg">Checkout button overlaps the footer on phones</span>
        </li>
        {OTHER_ISSUES.map((issue) => (
          <li key={issue.key} className="flex items-center gap-2.5 px-3 py-2">
            <PriorityIcon priority={issue.priority} />
            <span className="shrink-0 text-[12px] leading-4 tabular-nums text-fg-muted">{issue.key}</span>
            <span className="min-w-0 truncate text-[14px] leading-5 text-fg">{issue.title}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-border pt-3">
        <p id={captionId} className="text-[12px] leading-4 text-fg-muted">
          Set priority for KLN-142
        </p>
        <div role="group" aria-labelledby={captionId} className="mt-2 flex flex-wrap gap-1">
          {PRIORITIES.map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === priority ? "secondary" : "ghost"}
              aria-pressed={p === priority}
              leadingIcon={<PriorityIcon priority={p} label={null} />}
              onClick={() => setPriority(p)}
            >
              {PRIORITY_LABELS[p]}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
