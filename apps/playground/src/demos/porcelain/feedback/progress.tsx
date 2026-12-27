"use client";

import { Button, Progress } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// Bringing the bakery's old order book into the new shop.
const ROWS = 1240;

const number = new Intl.NumberFormat("en-GB");
const count = (n: number) => number.format(n);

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
      ? "Reading order-book.xlsx"
      : phase === "done"
        ? `Imported ${count(ROWS)} past orders`
        : `${phase === "paused" ? "Paused at" : "Importing"} ${count(rows)} of ${count(ROWS)} past orders`;
  // Importing is step 4 of 5 in setting up the shop.
  const steps = phase === "done" ? 4 : 3;
  const running = phase === "reading" || phase === "importing";

  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <Progress label={label} value={rows} max={ROWS} indeterminate={phase === "reading"} tone={phase === "done" ? "success" : "default"} />
      <Progress type="segments" label="Shop setup" value={steps} max={5} segments={5} valueText={`${steps} of 5 steps`} size="sm" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Progress type="circle" size="sm" tone="accent" value={7} max={10} label="Saturday: 7 of 10 trays booked" />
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
