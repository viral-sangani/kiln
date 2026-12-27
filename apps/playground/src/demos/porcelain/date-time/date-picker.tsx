"use client";

import { DatePicker } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Date picker: the start of a guided week, which only sets off on Saturdays in summer. */
const SEASON_START = new Date(2027, 4, 29);
const SEASON_END = new Date(2027, 8, 25);
const notSaturday = (date: Date) => date.getDay() !== 6;

export default function DatePickerDemo() {
  const [start, setStart] = useState<Date | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <DatePicker
        label="Group sets off"
        hint="Guided weeks start on a Saturday, end of May to late September."
        value={start}
        onValueChange={setStart}
        min={SEASON_START}
        max={SEASON_END}
        isDateDisabled={notSaturday}
        format={{ weekday: "short", day: "numeric", month: "short" }}
        locale="en-GB"
        name="setsOff"
        required
      />
      <DatePicker label="Date of birth, for the insurance" size="sm" locale="en-GB" name="birthday" />
    </div>
  );
}
