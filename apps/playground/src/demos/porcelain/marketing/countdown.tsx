"use client";

import { Countdown } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Countdown: a launch in large type, a pill, and one inside a sentence that finishes while you watch. */
const LAUNCH = Date.now() + ((3 * 24 + 7) * 60 + 18) * 60_000;

const DOORS = Date.now() + (54 * 60 + 30) * 1000;

export default function CountdownDemo() {
  const [soon, setSoon] = useState(() => Date.now() + 12_000);
  return (
    <div className="grid w-full justify-items-center gap-5">
      <Countdown target={LAUNCH} label="Time until launch" />
      <Countdown target={DOORS} variant="compact" units={["minutes", "seconds"]} label="Doors open in" completeLabel="Doors open" />
      <p className="m-0 text-center text-body text-ink-muted">
        Early-bird pricing ends in <Countdown target={soon} variant="inline" units={["minutes", "seconds"]} completeLabel="just now" label="Early-bird ends in" />.{" "}
        <button type="button" className="rounded-micro text-ink underline decoration-ink-faint underline-offset-[3px] outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-signal" onClick={() => setSoon(Date.now() + 12_000)}>
          Restart
        </button>
      </p>
    </div>
  );
}
