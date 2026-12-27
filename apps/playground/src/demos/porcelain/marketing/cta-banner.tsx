"use client";

import { CtaBanner, SegmentedControl } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── CTA banner ─────────────────────────────────────────────────────────────────────────────────
const CTA_ALIGNS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
];

export default function CtaBannerDemo() {
  const [align, setAlign] = useState<"start" | "center">("start");
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Banner alignment" size="sm" options={CTA_ALIGNS} value={align} onValueChange={(next) => setAlign(next as "start" | "center")} />
      <CtaBanner
        align={align}
        eyebrow="Kiln for teams"
        title="Ship your next screen in an afternoon"
        description="Every component in Light and Dark, wired to one set of tokens."
        primary={{ label: "Start free trial", onClick: () => setNote("Workspace created. Your 14-day team trial has started.") }}
        secondary={{ label: "Book a demo", onClick: () => setNote("Thanks. We'll email you a time within one working day.") }}
        note={align === "center" ? "No credit card required" : undefined}
      />
      <p role="status" className="min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}
