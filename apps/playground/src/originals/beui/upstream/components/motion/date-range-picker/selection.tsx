// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/date-range-picker/selection.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../../lib/utils";
import { useDateRangePickerContext } from "./context";

export type DateRangePickerSelectionProps = ComponentPropsWithoutRef<"p">;
export function DateRangePickerSelection({
  children,
  className,
  ...props
}: DateRangePickerSelectionProps) {
  const { value, dayCount, single, t } = useDateRangePickerContext(
    "DateRangePickerSelection",
  );
  if (single && children == null) return null;
  return (
    <p {...props} className={cn("text-xs text-muted-foreground", className)}>
      {children ??
        (dayCount
          ? t(dayCount === 1 ? "daySelected" : "daysSelected", {
              count: dayCount,
            })
          : value
            ? t("chooseEndDate")
            : t("chooseStartDate"))}
    </p>
  );
}
