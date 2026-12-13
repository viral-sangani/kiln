/* The same scene as Kiln's cta-banner demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: Kiln's segmented control and its start/center alignment. */
import { CtaBanner } from "../components/marketing/cta-banner";
import { useState } from "react";

export default function CtaBannerDemo() {
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <CtaBanner
        eyebrow="Kiln for teams"
        title="Ship your next screen in an afternoon"
        description="Every component in Light and Dark, wired to one set of tokens."
        primary={{ label: "Start free trial", onClick: () => setNote("Workspace created. Your 14-day team trial has started.") }}
        secondary={{ label: "Book a demo", onClick: () => setNote("Thanks. We'll email you a time within one working day.") }}
      />
      <p role="status" className="min-h-5 px-1 text-[13px] leading-5 text-fg-muted">
        {note}
      </p>
    </div>
  );
}
