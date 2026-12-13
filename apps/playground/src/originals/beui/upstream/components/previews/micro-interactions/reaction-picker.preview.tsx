// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/reaction-picker.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useRef } from "react";
import { ReactionPicker } from "../../motion/reaction-picker";
import { useAutoplay } from "./autoplay";

// The reactions the loop picks, in turn.
const PICKS = ["Love", "Fire", "Party", "Like"];

export function ReactionPickerPreview() {
  // One tick opens the tray, the next picks a reaction.
  const pick = useRef(0);
  const stage = useAutoplay(() => {
    const root = stage.ref.current;
    const label = PICKS[pick.current % PICKS.length];
    const option = root?.querySelector<HTMLButtonElement>(`[role="group"] button[aria-label="${label}"]`);
    if (option) {
      pick.current++;
      option.click();
    } else {
      root?.querySelector<HTMLButtonElement>('button[aria-haspopup="true"]')?.click();
    }
  }, 1300);

  return (
    // Room above for the tray to open into.
    <div {...stage} className="pt-12">
      <ReactionPicker sound count={24} />
    </div>
  );
}
