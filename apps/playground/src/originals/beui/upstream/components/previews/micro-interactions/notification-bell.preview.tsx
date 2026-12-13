// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/notification-bell.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { NotificationBell } from "../../motion/notification-bell";
import { useAutoplay } from "./autoplay";

export function NotificationBellPreview() {
  const [count, setCount] = useState(0);
  // A few arrive, then they are read and the badge clears.
  const stage = useAutoplay(() => setCount((value) => (value < 3 ? value + 1 : 0)), 1400);

  return (
    <div {...stage}>
      <NotificationBell sound count={count} onCountChange={setCount} />
    </div>
  );
}
