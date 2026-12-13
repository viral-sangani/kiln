/* The same scene as Kiln's popover demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the portal and the inset-padding option. */
import { Button } from "../components/actions/button";
import { Popover } from "../components/overlays/popover";
import { AlarmClock } from "lucide-react";
import { useState } from "react";

/* Popover: snooze an inbox thread. Picking a time closes the panel through its `close` API. */
const SNOOZE_TIMES = [
  { id: "later", label: "Later today", when: "6:00 PM" },
  { id: "tomorrow", label: "Tomorrow", when: "9:00 AM" },
  { id: "weekend", label: "This weekend", when: "Sat 9:00 AM" },
  { id: "next-week", label: "Next week", when: "Mon 9:00 AM" },
];

export default function PopoverDemo() {
  const [snoozed, setSnoozed] = useState<(typeof SNOOZE_TIMES)[number] | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <div className="flex items-center gap-3 rounded-[14px] bg-subtle p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium text-fg">Contract renewal for Q1</p>
          <p className="truncate text-[13px] text-fg-muted">Priya Raman · 3 messages</p>
        </div>
        <Popover
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<AlarmClock />}>
              Snooze
            </Button>
          }
          title="Snooze this thread"
          description="It leaves your inbox and comes back at the time you pick."
          showClose
          align="end"
          width={300}
        >
          {({ close }) => (
            <ul className="flex flex-col gap-0.5">
              {SNOOZE_TIMES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSnoozed(t);
                      close();
                    }}
                    className="flex h-9 w-full items-center justify-between gap-3 rounded-[12px] px-2.5 text-left text-[14px] text-fg outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-select"
                  >
                    <span>{t.label}</span>
                    <span className="text-[13px] tabular-nums text-fg-muted">{t.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      </div>
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p aria-live="polite" className="text-[13px] text-fg-muted">
          {snoozed ? `Snoozed until ${snoozed.label.toLowerCase()}, ${snoozed.when}.` : "In your inbox"}
        </p>
        {snoozed && (
          <Button size="xs" variant="ghost" onClick={() => setSnoozed(null)}>
            Undo
          </Button>
        )}
      </div>
    </div>
  );
}
