// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/message-status.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { MessageStatus, type MessageStatusValue } from "../../motion/message-status";
import { useAutoplay } from "./autoplay";

const STEPS: MessageStatusValue[] = ["sending", "sent", "delivered", "read"];

export function MessageStatusPreview() {
  const [step, setStep] = useState(0);
  const stage = useAutoplay(() => setStep((value) => (value + 1) % STEPS.length), 1200);

  return (
    <div {...stage}>
      <MessageStatus status={STEPS[step]} showLabel />
    </div>
  );
}
