// The pure helpers behind the site blocks: the header's and page header's scroll threshold, and the offices' hours.
import { describe, expect, it } from "vitest";
import { hourLabel, officeState, scrolledPast } from "../src/core/site-blocks.js";

describe("scrolledPast", () => {
  it("turns on past the threshold and off only below the release point", () => {
    expect(scrolledPast(false, 0, 16, 4)).toBe(false);
    expect(scrolledPast(false, 16, 16, 4)).toBe(false);
    expect(scrolledPast(false, 17, 16, 4)).toBe(true);
    // Between the release point and the threshold it keeps whatever it was, so a header doesn't flicker.
    expect(scrolledPast(true, 10, 16, 4)).toBe(true);
    expect(scrolledPast(false, 10, 16, 4)).toBe(false);
    expect(scrolledPast(true, 4, 16, 4)).toBe(false);
  });

  it("releases at half the threshold by default", () => {
    expect(scrolledPast(true, 5, 8)).toBe(true);
    expect(scrolledPast(true, 4, 8)).toBe(false);
  });
});

describe("officeState", () => {
  // 2026-12-14 is a Monday; every zone here is on standard time in December.
  const at = (iso: string) => new Date(iso);

  it("is open on a weekday inside the hours, in the office's own zone", () => {
    const now = at("2026-12-14T17:30:00Z");
    expect(officeState("America/Los_Angeles", now)).toEqual({ open: true, time: expect.stringMatching(/^9:30\sAM$/u) });
    expect(officeState("America/Toronto", now).open).toBe(true);
    expect(officeState("Europe/Lisbon", now).open).toBe(true);
    expect(officeState("Asia/Tokyo", now).open).toBe(false); // 02:30 on Tuesday
  });

  it("opens on the hour and closes on the closing hour", () => {
    expect(officeState("America/Los_Angeles", at("2026-12-14T16:59:00Z")).open).toBe(false);
    expect(officeState("America/Los_Angeles", at("2026-12-14T17:00:00Z")).open).toBe(true);
    expect(officeState("Europe/Lisbon", at("2026-12-14T17:59:00Z")).open).toBe(true);
    expect(officeState("Europe/Lisbon", at("2026-12-14T18:00:00Z")).open).toBe(false);
  });

  it("is closed at the weekend, judged by the office's day, not the viewer's", () => {
    expect(officeState("America/Los_Angeles", at("2026-12-13T20:00:00Z")).open).toBe(false); // Sunday noon
    const fridayInPortland = at("2026-12-18T23:30:00Z");
    expect(officeState("America/Los_Angeles", fridayInPortland).open).toBe(true);
    expect(officeState("Asia/Tokyo", fridayInPortland).open).toBe(false); // already Saturday
  });

  it("reads midnight as hour 0 and takes custom hours and a locale", () => {
    const midnight = at("2026-12-14T00:30:00Z");
    expect(officeState("Europe/Lisbon", midnight)).toEqual({ open: false, time: expect.stringMatching(/^12:30\sAM$/u) });
    expect(officeState("Europe/Lisbon", midnight, [0, 2]).open).toBe(true);
    expect(officeState("Europe/Lisbon", at("2026-12-14T19:00:00Z"), [8, 20]).open).toBe(true);
    expect(officeState("Europe/Lisbon", at("2026-12-14T17:05:00Z"), [9, 18], "en-GB").time).toBe("17:05");
  });
});

describe("hourLabel", () => {
  it("says whole hours the way people do", () => {
    expect(hourLabel(9)).toBe("9am");
    expect(hourLabel(12)).toBe("12pm");
    expect(hourLabel(18)).toBe("6pm");
    expect(hourLabel(0)).toBe("12am");
    expect(hourLabel(24)).toBe("12am");
    expect(hourLabel(-1)).toBe("11pm");
  });
});
