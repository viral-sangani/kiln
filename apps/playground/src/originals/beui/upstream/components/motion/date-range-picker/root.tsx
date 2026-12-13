// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/date-range-picker/root.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { MorphPopover } from "../popover-morph";
import { cn } from "../../../lib/utils";
import { DateRangePickerCalendar } from "./calendar";
import { DateRangePickerContext } from "./context";
import type { DateRangePickerProps } from "./types";
import { useDateRangePickerController } from "./use-date-range-picker";

/** Range state and popover root. Without children, renders the inline calendar. */
export function DateRangePicker({
  children,
  className,
  ...props
}: DateRangePickerProps) {
  const ctx = useDateRangePickerController(props);
  return (
    <DateRangePickerContext.Provider value={ctx}>
      <MorphPopover
        open={ctx.open}
        onOpenChange={ctx.setOpen}
        className={cn("max-w-full", children !== undefined && className)}
      >
        {children === undefined ? (
          <DateRangePickerCalendar className={className} />
        ) : (
          children
        )}
        {ctx.single && (
          <span role="status" className="sr-only">
            {ctx.announcement}
          </span>
        )}
      </MorphPopover>
    </DateRangePickerContext.Provider>
  );
}
