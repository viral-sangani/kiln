// Times of day and weeks for the calendar blocks (Appointment calendar, Planner calendar), in any locale. Every text
// goes through `Intl` and `sameSpaces`, so a page built on a server matches the browser's.
// Tested in packages/kiln/test/calendar-times.test.ts.
import { addDays, dateFormat, formatDate, sameSpaces, startOfDay, weekdayColumn, type Weekday } from "./dates.js";

/** A 12-hour clock ("9:30 AM") or a 24-hour one ("09:30"). */
export type ClockCycle = 12 | 24;

const clockOptions = (cycle: ClockCycle): Intl.DateTimeFormatOptions =>
  cycle === 12 ? { hour: "numeric", minute: "2-digit", hourCycle: "h12" } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };

/** The first day of the week that holds `date`, on a calendar whose weeks start on `weekStartsOn`. */
export function startOfWeekOn(date: Date, weekStartsOn: Weekday): Date {
  return addDays(startOfDay(date), -weekdayColumn(date, weekStartsOn));
}

/** "9:30 AM" or "09:30", as the locale writes it. */
export function formatClock(date: Date, locale: string, cycle: ClockCycle): string {
  return formatDate(date, locale, clockOptions(cycle));
}

/** A time that drops ":00" on a 12-hour clock: "10 AM", "10:30 AM"; on a 24-hour one "10:00". */
export function formatShortClock(date: Date, locale: string, cycle: ClockCycle): string {
  return cycle === 12 && date.getMinutes() === 0 ? formatDate(date, locale, { hour: "numeric", hourCycle: "h12" }) : formatClock(date, locale, cycle);
}

/** The time without AM or PM, for a grid whose hour labels already say which: "9:30", or "09:30" on a 24-hour clock. */
export function formatBareClock(date: Date, locale: string, cycle: ClockCycle): string {
  const parts = dateFormat(locale, clockOptions(cycle)).formatToParts(date);
  return sameSpaces(parts.filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("")).trim();
}

/** An hour mark for a time grid: "9 AM", or "09:00" on a 24-hour clock. */
export function formatHourMark(hour: number, locale: string, cycle: ClockCycle): string {
  const at = new Date(2023, 0, 1, hour);
  return formatDate(at, locale, cycle === 12 ? { hour: "numeric", hourCycle: "h12" } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

type RangePart = Intl.DateTimeFormatPart & { source?: "startRange" | "endRange" | "shared" };

/**
 * A short time range, the way the locale writes ranges: "10 – 11:30 AM" and "11 AM – 1 PM" in English, where the two
 * ends share AM or PM and whole hours drop ":00"; "10:00–11:30 Uhr" in German. A 24-hour clock keeps the minutes.
 */
export function formatClockRange(start: Date, end: Date, locale: string, cycle: ClockCycle): string {
  const format = dateFormat(locale, clockOptions(cycle)) as Intl.DateTimeFormat & { formatRangeToParts?: (a: Date, b: Date) => RangePart[] };
  if (typeof format.formatRangeToParts !== "function") return sameSpaces(`${format.format(start)} – ${format.format(end)}`);
  const parts = format.formatRangeToParts(start, end);
  if (cycle === 24 || !parts.some((p) => p.type === "dayPeriod")) return sameSpaces(parts.map((p) => p.value).join(""));
  const out: RangePart[] = [];
  for (const p of parts) {
    if (p.type === "minute") {
      const whole = p.source === "endRange" ? end.getMinutes() === 0 : p.source === "startRange" ? start.getMinutes() === 0 : start.getMinutes() === 0 && end.getMinutes() === 0;
      if (whole) {
        // The ":" before the minutes goes with them; a separator with spaces in it stays.
        const before = out[out.length - 1];
        if (before?.type === "literal" && before.source === p.source && !/\s/.test(before.value)) out.pop();
        continue;
      }
    }
    out.push(p);
  }
  return sameSpaces(out.map((p) => p.value).join(""));
}
