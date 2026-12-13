// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/date-range-picker/context.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { createContext, useContext } from "react";
import type { useDateRangePickerController } from "./use-date-range-picker";

type DateRangePickerContextValue = ReturnType<
  typeof useDateRangePickerController
>;
export const DateRangePickerContext =
  createContext<DateRangePickerContextValue | null>(null);
export function useDateRangePickerContext(part: string) {
  const context = useContext(DateRangePickerContext);
  if (!context) throw new Error(`${part} must be used within DateRangePicker`);
  return context;
}
