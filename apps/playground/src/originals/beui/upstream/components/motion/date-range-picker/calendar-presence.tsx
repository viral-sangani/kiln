// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/date-range-picker/calendar-presence.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useIsPresent } from "motion/react";
import type { ReactNode } from "react";

// The departing month's grid must leave the tab order as soon as exit begins.
export function CalendarPresence({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return <div inert={!present}>{children}</div>;
}
