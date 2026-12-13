// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/motion/date-range-picker.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerDropdown,
  DateRangePickerFooter,
  DateRangePickerGrid,
  DateRangePickerHeader,
  DateRangePickerSelection,
  DateRangePickerTrigger,
} from "../../motion/date-range-picker";

export function DateRangePickerPreview() {
  const [period] = useState(() => {
    const now = new Date();
    const date = (daysAgo: number) => {
      const day = new Date(now);
      day.setDate(day.getDate() - daysAgo);
      return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    };
    return {
      today: date(0),
      weekStart: date(6),
    };
  });
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <DateRangePickerDropdown
        mode="single"
        defaultValue={{ from: period.today }}
        max={period.today}
        closeOnSelect
      />
      <DateRangePicker
        label="Reporting period"
        defaultMonth={period.today}
        defaultValue={{ from: period.weekStart, to: period.today }}
        max={period.today}
      >
        <DateRangePickerTrigger />
        <DateRangePickerContent>
          <DateRangePickerCalendar className="w-full rounded-none border-0">
            <DateRangePickerHeader />
            <DateRangePickerGrid />
            <DateRangePickerFooter>
              <div className="flex items-center justify-between gap-2">
                <DateRangePickerSelection />
                <DateRangePickerClear />
              </div>
            </DateRangePickerFooter>
          </DateRangePickerCalendar>
        </DateRangePickerContent>
      </DateRangePicker>
    </div>
  );
}
