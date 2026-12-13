// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/date-range-picker/dropdown.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { cn } from "../../../lib/utils";
import { DateRangePickerCalendar } from "./calendar";
import { DateRangePickerContent } from "./content";
import { DateRangePicker } from "./root";
import { DateRangePickerTrigger } from "./trigger";
import type { DateRangePickerProps } from "./types";

export interface DateRangePickerDropdownProps
  extends Omit<DateRangePickerProps, "children"> {
  /** Trigger text while no range is picked. Default: "Select dates" */
  placeholder?: string;
  /** Classes merged onto the trigger button. */
  triggerClassName?: string;
  /** Classes merged onto the calendar. */
  calendarClassName?: string;
}
/** Convenience composition of the root, trigger, content and calendar. */
export function DateRangePickerDropdown({
  placeholder,
  triggerClassName,
  calendarClassName,
  autoFocus = true,
  showSummary = false,
  ...props
}: DateRangePickerDropdownProps) {
  return (
    <DateRangePicker {...props} autoFocus={autoFocus} showSummary={showSummary}>
      <DateRangePickerTrigger
        placeholder={placeholder}
        className={triggerClassName}
      />
      <DateRangePickerContent autoFocus={autoFocus}>
        <DateRangePickerCalendar
          className={cn("w-full rounded-none border-0", calendarClassName)}
        />
      </DateRangePickerContent>
    </DateRangePicker>
  );
}
