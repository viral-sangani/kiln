"use client";

import { useMemo, useState } from "react";
import { WheelPicker } from "@kilnui/react/porcelain";

/* Wheel picker: a date of birth on three wheels; the day wheel follows the month's length. */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const YEARS = Array.from({ length: 90 }, (_, i) => String(2010 - i));

export default function WheelPickerDemo() {
  const [month, setMonth] = useState("June");
  const [day, setDay] = useState("14");
  const [year, setYear] = useState("1994");
  const length = new Date(Number(year), MONTHS.indexOf(month) + 1, 0).getDate();
  const days = useMemo(() => Array.from({ length }, (_, i) => String(i + 1)), [length]);
  const shownDay = Number(day) > length ? String(length) : day;
  return (
    <fieldset className="m-0 w-full max-w-sm min-w-0 border-0 p-0">
      <legend className="mb-3 p-0 text-label font-medium leading-5 text-ink">Date of birth</legend>
      <div className="grid grid-cols-[1.5fr_0.8fr_1fr] gap-2">
        <WheelPicker aria-label="Month" options={MONTHS} value={month} onValueChange={setMonth} />
        <WheelPicker aria-label="Day" options={days} value={shownDay} onValueChange={setDay} />
        <WheelPicker aria-label="Year" options={YEARS} value={year} onValueChange={setYear} />
      </div>
      <p className="mt-3 text-caption leading-4 text-ink-muted">
        {month} {shownDay}, {year}
      </p>
    </fieldset>
  );
}
