// The calendar-day math behind Calendar, Date picker, Date range picker and Time picker (src/core/dates.ts).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  clampDay,
  compareDays,
  daysBetween,
  endOfMonth,
  formatDate,
  formatDayRange,
  formatRangeWith,
  formatTimeOfDay,
  localeHourCycle,
  dayPeriodNames,
  isDayInRange,
  isSameDay,
  minutesOfDay,
  monthGrid,
  monthNames,
  monthsBetween,
  normalizeRange,
  parseISODate,
  rangeHasBlockedDay,
  rangeLength,
  sameSpaces,
  startOfDay,
  timeOfDay,
  timeSlots,
  toISODate,
  weekStartOf,
  weekStartOfRegion,
  weekdayColumn,
  weekdayNames,
} from "../src/core/dates.js";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const iso = (dates: Date[]) => dates.map(toISODate);

describe("month grids", () => {
  it("lays out six full weeks that start on Sunday by default", () => {
    // March 2026 starts on a Sunday and has 31 days.
    const weeks = monthGrid(day(2026, 3, 18));
    expect(weeks).toHaveLength(6);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(toISODate(weeks[0][0])).toBe("2026-03-01");
    expect(toISODate(weeks[4][2])).toBe("2026-03-31");
    // The rest is filled with outside days from April.
    expect(iso(weeks[5])).toEqual(["2026-04-05", "2026-04-06", "2026-04-07", "2026-04-08", "2026-04-09", "2026-04-10", "2026-04-11"]);
  });

  it("starts each week on the given first day", () => {
    // March 2026 on a Monday-first calendar: the 1st (a Sunday) sits in the last column, after Feb 23–28.
    const monday = monthGrid(day(2026, 3, 1), 1);
    expect(iso(monday[0])).toEqual(["2026-02-23", "2026-02-24", "2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01"]);
    // Saturday-first: the week of the 1st starts on Saturday, February 28.
    expect(toISODate(monthGrid(day(2026, 3, 1), 6)[0][0])).toBe("2026-02-28");
    expect(weekdayColumn(day(2026, 3, 1), 1)).toBe(6);
    expect(weekdayColumn(day(2026, 3, 2), 1)).toBe(0);
  });

  it("covers February in a leap year and months that need six rows", () => {
    const feb = monthGrid(day(2028, 2, 10), 0).flat();
    expect(feb.filter((d) => d.getMonth() === 1)).toHaveLength(29);
    // August 2026 starts on a Saturday: 31 days need all six rows on a Sunday-first grid.
    const aug = monthGrid(day(2026, 8, 1), 0);
    expect(toISODate(aug[0][6])).toBe("2026-08-01");
    expect(toISODate(aug[5][1])).toBe("2026-08-31");
  });

  it("names weekdays and months through Intl, in the week's order", () => {
    expect(weekdayNames("en-US", 0).map((w) => w.short)).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
    expect(weekdayNames("en-US", 1)[0]).toEqual({ short: "Mon", long: "Monday" });
    expect(weekdayNames("de-DE", 1)[0].long).toBe("Montag");
    expect(monthNames("en-US")[2]).toEqual({ short: "Mar", long: "March" });
    expect(monthNames("fr-FR")[0].long).toBe("janvier");
  });
});

describe("the first day of the week", () => {
  it("follows the locale's region", () => {
    expect(weekStartOf("en-US")).toBe(0);
    expect(weekStartOf("en-GB")).toBe(1);
    expect(weekStartOf("de-DE")).toBe(1);
    expect(weekStartOf("fr")).toBe(1);
    expect(weekStartOf("ja-JP")).toBe(0);
    expect(weekStartOf("ar-EG")).toBe(6);
  });

  it("has a CLDR fallback for engines without week info, and survives a bad locale", () => {
    expect(weekStartOfRegion("US")).toBe(0);
    expect(weekStartOfRegion("br")).toBe(0);
    expect(weekStartOfRegion("DE")).toBe(1);
    expect(weekStartOfRegion("AE")).toBe(6);
    expect(weekStartOfRegion(undefined)).toBe(0);
    expect(weekStartOf("not a locale")).toBe(0);
  });
});

describe("stepping by days and months", () => {
  it("adds calendar days across month and year ends", () => {
    expect(toISODate(addDays(day(2026, 1, 31), 1))).toBe("2026-02-01");
    expect(toISODate(addDays(day(2026, 1, 1), -1))).toBe("2025-12-31");
    expect(toISODate(addDays(day(2026, 3, 9), -7))).toBe("2026-03-02");
  });

  it("keeps the day when moving by months, clamped to the shorter month", () => {
    expect(toISODate(addMonths(day(2026, 1, 31), 1))).toBe("2026-02-28");
    expect(toISODate(addMonths(day(2028, 1, 31), 1))).toBe("2028-02-29");
    expect(toISODate(addMonths(day(2026, 3, 31), -1))).toBe("2026-02-28");
    expect(toISODate(addMonths(day(2026, 5, 15), 12))).toBe("2027-05-15");
    expect(toISODate(addMonths(day(2026, 1, 15), -13))).toBe("2024-12-15");
    expect(toISODate(endOfMonth(day(2026, 2, 3)))).toBe("2026-02-28");
  });

  it("counts whole days and months, ignoring the time of day", () => {
    expect(daysBetween(day(2026, 3, 1), day(2026, 3, 31))).toBe(30);
    expect(daysBetween(new Date(2026, 2, 1, 23, 30), new Date(2026, 2, 2, 0, 15))).toBe(1);
    expect(monthsBetween(day(2025, 11, 30), day(2026, 2, 1))).toBe(3);
    expect(compareDays(new Date(2026, 2, 1, 22), day(2026, 3, 1))).toBe(0);
    expect(isSameDay(new Date(2026, 2, 1, 8), new Date(2026, 2, 1, 20))).toBe(true);
  });

  it("clamps a day into a min/max window", () => {
    const min = day(2026, 3, 10);
    const max = day(2026, 3, 20);
    expect(toISODate(clampDay(day(2026, 3, 1), min, max))).toBe("2026-03-10");
    expect(toISODate(clampDay(day(2026, 4, 1), min, max))).toBe("2026-03-20");
    expect(toISODate(clampDay(new Date(2026, 2, 15, 13), min, max))).toBe("2026-03-15");
    expect(toISODate(clampDay(day(2026, 4, 1)))).toBe("2026-04-01");
  });
});

// Daylight-saving days are 23 or 25 hours long, and some zones skipped midnight itself. Stepping by milliseconds goes
// wrong on those days; stepping by calendar fields does not.
describe.each([
  ["America/New_York", "2026-03-08", "2026-11-01"],
  ["Europe/London", "2026-03-29", "2026-10-25"],
  // Brazil's last DST start (2018-11-04) skipped midnight: 00:00 did not exist that day.
  ["America/Sao_Paulo", "2018-11-04", "2019-02-17"],
])("day steps across daylight-saving changes in %s", (zone, springForward, fallBack) => {
  const was = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = zone;
  });
  afterAll(() => {
    process.env.TZ = was;
  });

  it("really is in that zone, with a 23-hour day", () => {
    const d = parseISODate(springForward)!;
    const [before, after] = [addDays(d, -1), addDays(d, 1)];
    expect(new Set([before, d, after].map((x) => x.getTimezoneOffset())).size).toBe(2);
    expect(Math.min(d.getTime() - before.getTime(), after.getTime() - d.getTime())).toBeLessThan(24 * 3600_000);
  });

  it("steps one calendar day at a time through the change, both ways", () => {
    for (const change of [springForward, fallBack]) {
      const d = parseISODate(change)!;
      const before = addDays(d, -1);
      expect(d.getDate()).toBe(Number(change.slice(8)));
      expect(toISODate(addDays(before, 1))).toBe(change);
      expect(toISODate(addDays(d, 1))).toBe(toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)));
      expect(daysBetween(before, addDays(d, 1))).toBe(2);
      // A week of steps lands exactly 7 days later, never 6 or 8.
      let walk = before;
      for (let i = 0; i < 7; i++) walk = addDays(walk, 1);
      expect(daysBetween(before, walk)).toBe(7);
      expect(walk.getHours()).toBeLessThanOrEqual(1);
    }
  });

  it("keeps the grid of the changing month whole and in order", () => {
    const days = monthGrid(parseISODate(springForward)!, 1).flat();
    expect(new Set(iso(days)).size).toBe(42);
    for (let i = 1; i < days.length; i++) expect(daysBetween(days[i - 1], days[i])).toBe(1);
    expect(iso(days)).toContain(springForward);
  });

  it("counts a range over the change by days, not hours", () => {
    const from = addDays(parseISODate(springForward)!, -2);
    expect(rangeLength({ from, to: addDays(from, 4) })).toBe(5);
    expect(isDayInRange(parseISODate(springForward)!, { from, to: addDays(from, 4) })).toBe(true);
  });
});

describe("ranges", () => {
  it("puts the ends in order and drops the time of day", () => {
    const r = normalizeRange(new Date(2026, 2, 9, 15), day(2026, 3, 2));
    expect(toISODate(r.from)).toBe("2026-03-02");
    expect(toISODate(r.to)).toBe("2026-03-09");
    expect(r.to.getHours()).toBe(0);
    const same = normalizeRange(day(2026, 3, 2), day(2026, 3, 2));
    expect(isSameDay(same.from, same.to)).toBe(true);
  });

  it("tests membership with the ends included, and a start-only range as one day", () => {
    const range = { from: day(2026, 3, 2), to: day(2026, 3, 9) };
    expect(isDayInRange(day(2026, 3, 2), range)).toBe(true);
    expect(isDayInRange(new Date(2026, 2, 9, 23), range)).toBe(true);
    expect(isDayInRange(day(2026, 3, 10), range)).toBe(false);
    expect(isDayInRange(day(2026, 3, 2), { from: day(2026, 3, 2) })).toBe(true);
    expect(isDayInRange(day(2026, 3, 3), { from: day(2026, 3, 2) })).toBe(false);
    expect(isDayInRange(day(2026, 3, 3), null)).toBe(false);
    expect(rangeLength(range)).toBe(8);
    expect(rangeLength({ from: day(2026, 3, 2) })).toBe(1);
  });

  it("finds a blocked day inside a range, in either order", () => {
    const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
    expect(rangeHasBlockedDay(day(2026, 3, 2), day(2026, 3, 6), weekend)).toBe(false);
    expect(rangeHasBlockedDay(day(2026, 3, 9), day(2026, 3, 5), weekend)).toBe(true);
  });

  it("formats a range through Intl", () => {
    const text = (from: Date, to: Date) => formatDayRange({ from, to }, "en-US");
    expect(text(day(2026, 3, 3), day(2026, 3, 9))).toBe("Mar 3 – 9, 2026");
    expect(text(day(2026, 3, 3), day(2026, 3, 3))).toBe("Mar 3, 2026");
    expect(text(day(2026, 12, 28), day(2027, 1, 3))).toBe("Dec 28, 2026 – Jan 3, 2027");
  });

  it("writes only plain spaces, so a page built on a server matches the browser's", () => {
    // Node puts thin spaces around the dash and a narrow no-break space before PM; Chrome writes plain ones.
    expect(sameSpaces("Mar\u00A03\u2009–\u20099, 2026 4:30\u202FPM")).toBe("Mar 3 – 9, 2026 4:30 PM");
    const plain = (text: string) => expect(text).not.toMatch(/[^\S ]/);
    plain(formatDayRange({ from: day(2026, 3, 3), to: day(2026, 3, 9) }, "en-US"));
    plain(formatDayRange({ from: day(2026, 3, 3), to: day(2026, 4, 2) }, "fr-FR", { day: "numeric", month: "long" }));
    plain(formatRangeWith(new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }), Date.UTC(2026, 2, 3, 9), Date.UTC(2026, 2, 3, 16, 30)));
    plain(formatDate(day(2026, 3, 3), "en-US", { hour: "numeric", minute: "2-digit" }));
    plain(formatTimeOfDay(990, "en-US", 12));
    expect(formatRangeWith(new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), Date.UTC(2026, 2, 3), Date.UTC(2026, 2, 9))).toBe("Mar 3 – 9");
  });
});

describe("ISO dates", () => {
  it("round-trips local days", () => {
    expect(toISODate(day(2026, 3, 9))).toBe("2026-03-09");
    expect(toISODate(parseISODate("2026-03-09")!)).toBe("2026-03-09");
    expect(parseISODate("0042-01-05")!.getFullYear()).toBe(42);
  });

  it("rejects what is not a real day", () => {
    for (const bad of ["2026-02-30", "2026-13-01", "2026-3-9", "", "soon", null, undefined]) expect(parseISODate(bad)).toBeNull();
    expect(startOfDay(new Date(2026, 2, 9, 18, 45)).getHours()).toBe(0);
  });
});

describe("times of day", () => {
  it("reads and writes HH:MM", () => {
    expect(minutesOfDay("16:30")).toBe(990);
    expect(minutesOfDay("9:05")).toBe(545);
    expect(minutesOfDay("24:00")).toBeNull();
    expect(minutesOfDay("noon")).toBeNull();
    expect(timeOfDay(990)).toBe("16:30");
    expect(timeOfDay(1440)).toBe("00:00");
    expect(timeOfDay(-15)).toBe("23:45");
  });

  it("lists slots every step minutes inside min and max", () => {
    expect(timeSlots(30, 9 * 60, 11 * 60)).toEqual([540, 570, 600, 630, 660]);
    expect(timeSlots(15, 9 * 60 + 5, 10 * 60)).toEqual([555, 570, 585, 600]);
    expect(timeSlots(60)).toHaveLength(24);
    expect(timeSlots(0, 0, 3)).toEqual([0, 1, 2, 3]);
  });

  it("formats 12- and 24-hour clocks through Intl", () => {
    expect(formatTimeOfDay(990, "en-US", 12)).toBe("4:30 PM");
    expect(formatTimeOfDay(990, "en-US", 24)).toBe("16:30");
    expect(formatTimeOfDay(0, "en-US", 12)).toBe("12:00 AM");
    expect(formatTimeOfDay(5, "en-GB", 24)).toBe("00:05");
  });

  it("knows each locale's clock and its AM and PM names", () => {
    expect(localeHourCycle("en-US")).toBe(12);
    expect(localeHourCycle("en-GB")).toBe(24);
    expect(localeHourCycle("de-DE")).toBe(24);
    expect(localeHourCycle("ja-JP")).toBe(24);
    expect(dayPeriodNames("en-US")).toEqual(["AM", "PM"]);
    const [am, pm] = dayPeriodNames("fr-FR");
    expect(am).not.toBe(pm);
  });
});
