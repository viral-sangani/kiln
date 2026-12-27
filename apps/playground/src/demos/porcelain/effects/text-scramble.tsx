"use client";

import { Button, TextScramble } from "@kilnui/react/porcelain";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

/* Text scramble: a site's nav that scrambles on hover, and a door code that decodes when a new one is issued. */
const NAV = ["Tonight", "Telescopes", "Events", "Visit"];
const CODES = ["ORION-4417", "LYRA-0923", "CYGNUS-2286"];

export default function TextScrambleDemo() {
  const [code, setCode] = useState(0);
  return (
    <div className="flex w-full max-w-sm flex-col gap-5 rounded-panel bg-panel p-5 shadow-resting">
      <nav aria-label="Observatory" className="-mx-2 flex flex-wrap gap-1">
        {NAV.map((item) => (
          <a
            key={item}
            href={`#${item.toLowerCase()}`}
            className="inline-flex h-8 items-center rounded-control-sm px-2 text-label font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
          >
            <TextScramble text={item} playOnHover />
          </a>
        ))}
      </nav>
      <div className="flex flex-col gap-1">
        <p className="text-label leading-5 text-ink-muted">Late-entry door code</p>
        <div className="flex flex-wrap items-center gap-3">
          <TextScramble text={CODES[code]!} className="font-mono text-title-sm font-medium leading-7 tracking-wide text-ink" />
          <Button size="xs" variant="secondary" leadingIcon={<RefreshCw />} onClick={() => setCode((i) => (i + 1) % CODES.length)}>
            New code
          </Button>
        </div>
      </div>
    </div>
  );
}
