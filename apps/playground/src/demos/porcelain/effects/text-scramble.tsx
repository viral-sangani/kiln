"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/porcelain";
import { TextScramble } from "@kiln/ui/porcelain";
import { KeyRound } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text scramble ──────────────────────────────────────────────────────────────────────────────
const INVITE_CODES = ["KILN-7Q4M-2XRT", "KILN-H8ZD-5NWA", "KILN-3PCV-9LKE"];

const NAV_ITEMS = ["Work", "About", "Journal", "Contact"];

export default function TextScrambleDemo() {
  const [index, setIndex] = useState(0);
  return (
    <div className={`${tile} flex flex-col gap-5`}>
      <nav aria-label="Studio" className="flex flex-wrap gap-1">
        {NAV_ITEMS.map((item) => (
          <button
            key={item}
            type="button"
            className="inline-flex h-8 items-center rounded-control-sm px-3 text-label font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            <TextScramble text={item} playOnHover />
          </button>
        ))}
      </nav>
      <div className="flex flex-col gap-2">
        <p className="text-label leading-5 text-ink-muted">Your invite code</p>
        <div className="flex flex-wrap items-center gap-3">
          <TextScramble text={INVITE_CODES[index]!} className="font-mono text-title-sm font-medium leading-7 tracking-wide text-ink" />
          <Button size="xs" variant="secondary" leadingIcon={<KeyRound />} onClick={() => setIndex((i) => (i + 1) % INVITE_CODES.length)}>
            New code
          </Button>
        </div>
      </div>
    </div>
  );
}
