"use client";

import { Button, MorphDialog } from "@kiln/ui/porcelain";
import { Check } from "lucide-react";
import { useState } from "react";

/* Morph dialog: changing plan in three views inside one panel. */
const PLANS = [
  { id: "starter", name: "Starter", price: "Free", detail: "1 project, 2 GB of storage" },
  { id: "studio", name: "Studio", price: "$12 a month", detail: "Unlimited projects, 100 GB" },
  { id: "team", name: "Team", price: "$32 a month", detail: "Shared spaces, roles and audit log" },
];

export default function MorphDialogDemo() {
  const [plan, setPlan] = useState(PLANS[1]!);
  return (
    <MorphDialog trigger={<Button variant="secondary">Change plan</Button>} defaultView="plans">
      {({ view, setView, close }) =>
        view === "plans" ? (
          <div className="grid gap-3">
            <h2 className="pr-10 text-title-sm font-semibold leading-6 text-ink">Choose a plan</h2>
            <div className="grid gap-1.5">
              {PLANS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setPlan(option);
                    setView("confirm");
                  }}
                  className="grid gap-0.5 rounded-control bg-tint px-3.5 py-3 text-left outline-none transition-colors hover:bg-ink/[0.08] focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <span className="flex items-baseline justify-between gap-3 text-body font-medium text-ink">
                    {option.name}
                    <span className="text-label font-normal text-ink-muted">{option.price}</span>
                  </span>
                  <span className="text-label text-ink-muted">{option.detail}</span>
                </button>
              ))}
            </div>
          </div>
        ) : view === "confirm" ? (
          <div className="grid gap-4">
            <div className="grid gap-1">
              <h2 className="pr-10 text-title-sm font-semibold leading-6 text-ink">Switch to {plan.name}?</h2>
              <p className="text-body text-ink-muted">
                You’ll pay {plan.price.toLowerCase()} from your next invoice on 1 January. Your projects stay as they are.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setView("plans")}>
                Back
              </Button>
              <Button onClick={() => setView("done")}>Switch plan</Button>
            </div>
          </div>
        ) : (
          <div className="grid justify-items-center gap-3 py-2 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-positive-wash text-positive-ink">
              <Check aria-hidden size={20} />
            </span>
            <h2 className="text-title-sm font-semibold leading-6 text-ink">You’re on {plan.name}</h2>
            <p className="text-body text-ink-muted">We’ve emailed a receipt to the billing address.</p>
            <Button className="mt-1" onClick={close}>
              Done
            </Button>
          </div>
        )
      }
    </MorphDialog>
  );
}
