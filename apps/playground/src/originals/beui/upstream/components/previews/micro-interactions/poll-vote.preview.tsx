// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/poll-vote.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { PollVote } from "../../motion/poll-vote";
import { useAutoplay } from "./autoplay";

const OPTIONS = [
  { id: "springs", label: "Springs", votes: 42 },
  { id: "curves", label: "Easing curves", votes: 27 },
  { id: "both", label: "Both, it depends", votes: 31 },
];
// Vote, move the vote, clear; then vote again.
const STEPS = [null, "springs", "both", null, "curves", null];

export function PollVotePreview() {
  const [step, setStep] = useState(0);
  const stage = useAutoplay(() => setStep((value) => (value + 1) % STEPS.length), 1800);

  return (
    <div {...stage} className="w-72">
      <PollVote
        sound
        options={OPTIONS}
        value={STEPS[step]}
        onValueChange={(next) => setStep(Math.max(0, STEPS.indexOf(next)))}
      />
    </div>
  );
}
