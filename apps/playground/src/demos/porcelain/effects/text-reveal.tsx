"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/porcelain";
import { TextReveal } from "@kiln/ui/porcelain";
import { RotateCcw } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text reveal ────────────────────────────────────────────────────────────────────────────────
export default function TextRevealDemo() {
  // A new key replays the entrance.
  const [run, setRun] = useState(0);
  return (
    <div className={`${tile} flex flex-col items-start gap-3`}>
      <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Release 2.4</p>
      <TextReveal key={`title-${run}`} as="h2" text={"Ship the release notes\nbefore lunch"} className="max-w-[18ch] text-display-sm font-semibold leading-9 tracking-tight" />
      <TextReveal
        key={`body-${run}`}
        as="p"
        delay={0.35}
        text="Drafts write themselves from merged pull requests, so your team reviews instead of rewriting."
        className="max-w-[44ch] text-body leading-6 text-ink-muted"
      />
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
    </div>
  );
}
