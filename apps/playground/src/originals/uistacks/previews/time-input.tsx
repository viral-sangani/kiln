/* The same scene as Kiln's time-input demo, built from the UI Stacks original. */
import { TimeInput, formatTime } from "../components/text-entry/time-input";
import { useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const minutesOf = (v: string) => {
  const hit = /^(\d{2}):(\d{2})$/.exec(v);
  return hit ? Number(hit[1]) * 60 + Number(hit[2]) : null;
};

const lengthOf = (m: number) => (m % 60 === 0 ? count(m / 60, "hour", "hours") : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);

const clockNow = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default function TimeInputDemo() {
  // The start counts from the real time, so its hint reads "In 3 hours" and so on.
  const [now] = useState(clockNow);
  const [start, setStart] = useState("14:00");
  const [end, setEnd] = useState("15:00");
  const a = minutesOf(start);
  const b = minutesOf(end);
  const ordered = a !== null && b !== null && b > a;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <TimeInput label="Starts" value={start} onValueChange={setStart} suggestions={30} min="08:00" max="20:00" relativeTo={now} />
        <TimeInput
          label="Ends"
          value={end}
          onValueChange={setEnd}
          suggestions={30}
          min="08:00"
          max="20:00"
          error={a !== null && b !== null && !ordered ? `Pick a time after ${formatTime(a)}.` : undefined}
        />
      </div>
      <p role="status" className="text-[13px] text-fg-muted">
        {ordered ? `Design review, ${formatTime(a)} to ${formatTime(b)} (${lengthOf(b - a)})` : "Pick when the review starts and ends."}
      </p>
    </div>
  );
}
