"use client";

import { Button, TodoList, type TodoListItem } from "@kilnui/react/porcelain";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";

/* A coding agent's plan for a library catalogue's holds bug. Step through it to see tasks start, finish and get
   skipped; once everything is done the list folds away. */
const PLAN: { id: string; title: string; skip?: string }[] = [
  { id: "repro", title: "Reproduce #1184 with a failing test" },
  { id: "queue", title: "Let any branch fill a hold" },
  { id: "route", title: "Route the copy to the pickup branch" },
  { id: "notice", title: "Send an \u201con its way\u201d notice instead of \u201cready\u201d" },
  { id: "staff", title: "Show in-transit holds on the staff screen", skip: "Already listed under Transfers; no change needed." },
  { id: "backfill", title: "Write a migration for the holds skipped since October" },
  { id: "tests", title: "Run the full test suite" },
];

/** The plan after `step` tasks: those are finished (or skipped), the next one is in progress, the rest wait. */
const planAt = (step: number): TodoListItem[] =>
  PLAN.map(({ id, title, skip }, i) => ({
    id,
    title,
    status: i < step ? (skip ? "skipped" : "done") : i === step ? "in-progress" : "pending",
    detail: skip && i < step ? skip : undefined,
  }));

export default function TodoListDemo() {
  const [step, setStep] = useState(2);
  const finished = step >= PLAN.length;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <TodoList title="Fix skipped holds" items={planAt(step)} maxHeight={400} />
      <Button size="sm" variant="secondary" leadingIcon={finished ? <RotateCcw /> : undefined} trailingIcon={finished ? undefined : <ArrowRight />} onClick={() => setStep(finished ? 0 : step + 1)}>
        {finished ? "Start over" : "Next task"}
      </Button>
    </div>
  );
}
