"use client";

import { Button } from "@kiln/ui/porcelain";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { TodoList, type TodoListItem } from "@kiln/ui/porcelain";
import { ArrowRight } from "lucide-react";

/* Todo list: an agent's plan for a dark mode feature. Step through it to see tasks start, finish and get skipped;
   once everything is done the list folds away. */
const PLAN: { id: string; title: string; skip?: boolean }[] = [
  { id: "tokens", title: "Add dark colour tokens" },
  { id: "toggle", title: "Build the theme toggle" },
  { id: "persist", title: "Remember the choice across visits" },
  { id: "system", title: "Follow the system setting by default" },
  { id: "screens", title: "Update the screenshots in the docs", skip: true },
  { id: "tests", title: "Test both modes" },
];

/** The plan after `step` tasks: those are finished (or skipped), the next one is in progress, the rest wait. */
const planAt = (step: number): TodoListItem[] =>
  PLAN.map(({ id, title, skip }, i) => ({
    id,
    title,
    status: i < step ? (skip ? "skipped" : "done") : i === step ? "in-progress" : "pending",
    detail: skip && i < step ? "The docs build makes new screenshots on its own." : undefined,
  }));

export default function TodoListDemo() {
  const [step, setStep] = useState(2);
  const finished = step >= PLAN.length;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <TodoList title="Dark mode" items={planAt(step)} />
      <Button
        size="sm"
        variant="secondary"
        leadingIcon={finished ? <RotateCcw /> : undefined}
        trailingIcon={finished ? undefined : <ArrowRight />}
        onClick={() => setStep(finished ? 0 : step + 1)}
      >
        {finished ? "Start over" : "Next task"}
      </Button>
    </div>
  );
}
