/* The same scene as Kiln's progress demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { Progress } from "../components/feedback/progress";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-[20px] bg-surface shadow-[var(--shadow-card)]";

const panel = `${card} p-4`;

// ─── Progress ───────────────────────────────────────────────────────────────────────────────────
const ROWS = 1240;

const count = (n: number) => n.toLocaleString("en-US");

type ImportPhase = "paused" | "reading" | "importing" | "done";

export default function ProgressDemo() {
  const [phase, setPhase] = useState<ImportPhase>("paused");
  const [rows, setRows] = useState(768);

  useEffect(() => {
    if (phase === "reading") {
      const id = setTimeout(() => setPhase("importing"), 900);
      return () => clearTimeout(id);
    }
    if (phase === "importing") {
      const id = setInterval(() => setRows((r) => Math.min(ROWS, r + 62)), 150);
      return () => clearInterval(id);
    }
  }, [phase]);
  useEffect(() => {
    if (phase === "importing" && rows >= ROWS) setPhase("done");
  }, [phase, rows]);

  const label =
    phase === "reading"
      ? "Reading transactions.csv"
      : phase === "done"
        ? `Imported ${count(ROWS)} transactions`
        : `${phase === "paused" ? "Paused at" : "Importing"} ${count(rows)} of ${count(ROWS)} transactions`;
  // Importing is step 4 of 5 in workspace setup.
  const steps = phase === "done" ? 4 : 3;
  const running = phase === "reading" || phase === "importing";

  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <Progress label={label} value={rows} max={ROWS} indeterminate={phase === "reading"} tone={phase === "done" ? "success" : "default"} />
      <Progress type="segments" label="Workspace setup" value={steps} max={5} segments={5} valueText={`${steps} of 5 steps`} size="sm" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Progress type="circle" size="sm" tone="accent" value={6.8} max={10} label="Storage: 6.8 of 10 GB" />
        <Button
          size="sm"
          variant={running ? "secondary" : "primary"}
          onClick={() => {
            if (running) setPhase("paused");
            else if (phase === "done") {
              setRows(0);
              setPhase("reading");
            } else setPhase("importing");
          }}
        >
          {running ? "Pause" : phase === "done" ? "Import again" : "Resume import"}
        </Button>
      </div>
    </div>
  );
}
