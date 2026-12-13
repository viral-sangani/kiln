/* The same scene as Kiln's checkbox demo, built from the UI Stacks original. */
import { Checkbox, type CheckedState } from "../components/choice/checkbox";
import { useId, useState } from "react";

/* Checkbox: a parent box that goes mixed when only some of its items are on. */
const ALERTS = [
  { id: "mentions", label: "Mentions and replies", description: "When someone tags you or answers your comment." },
  { id: "assigned", label: "Tasks assigned to me" },
  { id: "digest", label: "Weekly project digest", description: "A Monday recap of what moved last week." },
];

export default function CheckboxDemo() {
  const titleId = useId();
  const [on, setOn] = useState<Record<string, boolean>>({ mentions: true, assigned: true, digest: false });
  const count = ALERTS.filter((a) => on[a.id]).length;
  const all: CheckedState = count === ALERTS.length ? true : count === 0 ? false : "mixed";
  return (
    <div role="group" aria-labelledby={titleId} className="flex w-full max-w-sm flex-col gap-3">
      <p id={titleId} className="text-[14px] font-medium text-fg">
        Email me about
      </p>
      <Checkbox label="All project activity" checked={all} onCheckedChange={(next) => setOn(Object.fromEntries(ALERTS.map((a) => [a.id, next])))} />
      <div className="flex flex-col gap-3 pl-6.5">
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
      <div className="border-t border-border pt-3">
        <Checkbox size="sm" label="Security alerts" description="Always on. Your workspace admin requires them." checked disabled />
      </div>
    </div>
  );
}
