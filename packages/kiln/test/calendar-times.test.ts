// The calendar blocks' times of day: English exactly as the blocks wrote it before they took a locale, and other
// locales in their own style.
import { describe, expect, it } from "vitest";
import { formatBareClock, formatClock, formatClockRange, formatHourMark, formatShortClock, startOfWeekOn } from "../src/core/calendar-times.js";
import { formatTimeRange } from "../src/core/panelo-blocks.js";
import { sameSpaces } from "../src/core/dates.js";

const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m);

describe("calendar times", () => {
  it("writes English ranges as the blocks did, with plain spaces", () => {
    for (const [a, b] of [
      [at(10), at(11, 30)],
      [at(11), at(13)],
      [at(10), at(11)],
      [at(9, 15), at(9, 45)],
      [at(23, 30), at(23, 45)],
    ]) {
      expect(formatClockRange(a, b, "en-US", 12)).toBe(sameSpaces(formatTimeRange(a, b, { compact: true })));
      expect(formatClockRange(a, b, "en-US", 24)).toBe(sameSpaces(formatTimeRange(a, b, { hour24: true })));
    }
    expect(formatClockRange(at(10), at(11, 30), "en-US", 12)).toBe("10 – 11:30 AM");
    expect(formatClockRange(at(11), at(13), "en-US", 12)).toBe("11 AM – 1 PM");
  });

  it("writes single times, hour marks and bare times in the locale's style", () => {
    expect(formatClock(at(14, 5), "en-US", 12)).toBe("2:05 PM");
    expect(formatClock(at(9, 5), "en-US", 24)).toBe("09:05");
    expect(formatShortClock(at(10), "en-US", 12)).toBe("10 AM");
    expect(formatShortClock(at(10, 30), "en-US", 12)).toBe("10:30 AM");
    expect(formatBareClock(at(14, 30), "en-US", 12)).toBe("2:30");
    expect(formatHourMark(14, "en-US", 12)).toBe("2 PM");
    expect(formatHourMark(9, "de-DE", 24)).toBe("09:00");
    expect(formatClockRange(at(10), at(11, 30), "de-DE", 24)).toBe("10:00–11:30 Uhr");
    expect(formatBareClock(at(14, 30), "ko-KR", 12)).toBe("2:30");
  });

  it("finds the first day of a week on any weekday", () => {
    // Thursday, December 10, 2026.
    expect(startOfWeekOn(at(10), 1)).toEqual(new Date(2026, 11, 7));
    expect(startOfWeekOn(at(10), 0)).toEqual(new Date(2026, 11, 6));
    expect(startOfWeekOn(at(10), 6)).toEqual(new Date(2026, 11, 5));
  });
});
