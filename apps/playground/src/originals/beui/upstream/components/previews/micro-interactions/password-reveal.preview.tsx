// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/password-reveal.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { PasswordReveal } from "../../motion/password-reveal";
import { useAutoplay } from "./autoplay";

export function PasswordRevealPreview() {
  const [visible, setVisible] = useState(false);
  const stage = useAutoplay(() => setVisible((value) => !value), 1800);

  return (
    <div {...stage} className="w-64">
      <PasswordReveal
        sound
        defaultValue="hunter2-beui"
        visible={visible}
        onVisibleChange={setVisible}
      />
    </div>
  );
}
