// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/confetti.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { PartyPopper } from "lucide-react";
import { Button } from "../../motion/button";
import { confetti } from "../../motion/confetti";

export function ConfettiPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button onClick={(event) => confetti({ origin: event.currentTarget })}>
        <PartyPopper aria-hidden="true" className="size-4" />
        Celebrate
      </Button>
      <Button
        variant="secondary"
        onClick={(event) => confetti({ origin: event.currentTarget, count: 30, power: 0.6 })}
      >
        Small pop
      </Button>
    </div>
  );
}
