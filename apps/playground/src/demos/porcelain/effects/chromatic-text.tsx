"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/porcelain";
import { ChromaticText } from "@kiln/ui/porcelain";
import { RotateCcw } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Chromatic text ─────────────────────────────────────────────────────────────────────────────
export default function ChromaticTextDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className={`${tile} flex flex-col items-start gap-4`}>
      <h2 className="m-0 text-display-sm font-semibold leading-9 tracking-tight">
        <ChromaticText key={run} prefix="Built for" words={["designers", "engineers", "writers", "everyone"]} />
      </h2>
      <p className="max-w-[44ch] text-body leading-6 text-ink-muted">One workspace for the people who make the product, from the first sketch to the release.</p>
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
    </div>
  );
}
