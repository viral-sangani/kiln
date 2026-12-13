// The pure helpers behind the work page blocks (week dashboard, dispatch board, appointment calendar).
import { describe, expect, it } from "vitest";
import { workAgo, workClash, workDayLabel, workNextFree, type WorkSpan } from "../src/core/work-pages.js";

// Thursday, December 10, 2026.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
const span = (id: string, day: number, from: number, to: number) => ({ id, start: at(day, Math.floor(from), (from % 1) * 60), end: at(day, Math.floor(to), (to % 1) * 60) });

describe("workClash", () => {
  const items = [span("a", 10, 9, 10), span("b", 10, 13, 14.5)];

  it("finds the first item that overlaps", () => {
    expect(workClash(items, at(10, 9, 30), at(10, 11))?.id).toBe("a");
    expect(workClash(items, at(10, 12), at(10, 16))?.id).toBe("b");
    expect(workClash(items, at(10, 8), at(10, 15))?.id).toBe("a");
  });

  it("lets touching ends sit side by side", () => {
    expect(workClash(items, at(10, 10), at(10, 13))).toBeUndefined();
    expect(workClash(items, at(10, 8), at(10, 9))).toBeUndefined();
  });

  it("skips the item being edited", () => {
    expect(workClash(items, at(10, 9, 30), at(10, 10, 30), "a")).toBeUndefined();
    expect(workClash(items, at(10, 9, 30), at(10, 13, 30), "a")?.id).toBe("b");
  });
});

describe("workNextFree", () => {
  const none = () => [] as WorkSpan[];

  it("rounds the start up to the step, counted from midnight", () => {
    expect(workNextFree({ minutes: 60, from: at(10, 11, 5), resources: ["juno"], busy: none })).toEqual({ start: at(10, 11, 30), end: at(10, 12, 30), resource: "juno" });
    expect(workNextFree({ minutes: 60, from: at(10, 11, 5), resources: ["juno"], busy: none, step: 15 })?.start).toEqual(at(10, 11, 15));
    expect(workNextFree({ minutes: 60, from: at(10, 11), resources: ["juno"], busy: none })?.start).toEqual(at(10, 11));
  });

  it("keeps to opening hours and skips closed days", () => {
    // Before opening: the day's first slot.
    expect(workNextFree({ minutes: 45, from: at(10, 6), resources: ["juno"], busy: none })?.start).toEqual(at(10, 8));
    // Too late to finish by close: the next morning.
    expect(workNextFree({ minutes: 90, from: at(10, 19), resources: ["juno"], busy: none })?.start).toEqual(at(11, 8));
    // Saturday evening, closed Sundays: Monday morning.
    expect(workNextFree({ minutes: 60, from: at(12, 19, 30), resources: ["juno"], busy: none, closedDays: [0] })?.start).toEqual(at(14, 8));
    // A slot may end exactly at closing time.
    expect(workNextFree({ minutes: 60, from: at(10, 19), resources: ["juno"], busy: none })?.end).toEqual(at(10, 20));
  });

  it("allows a slot that ends at midnight, and none that crosses it", () => {
    const late = { resources: ["juno"], busy: none, openHour: 0, closeHour: 24 };
    expect(workNextFree({ ...late, minutes: 60, from: at(10, 23) })).toEqual({ start: at(10, 23), end: at(11, 0), resource: "juno" });
    expect(workNextFree({ ...late, minutes: 60, from: at(10, 23, 30) })?.start).toEqual(at(11, 0));
  });

  it("gives the slot to the first free resource, in order", () => {
    const busy = (r: string) => (r === "juno" ? [span("x", 10, 9, 12)] : r === "rafe" ? [span("y", 10, 9, 10)] : []);
    expect(workNextFree({ minutes: 60, from: at(10, 9), resources: ["juno", "rafe", "wren"], busy })).toEqual({ start: at(10, 9), end: at(10, 10), resource: "wren" });
    expect(workNextFree({ minutes: 60, from: at(10, 9), resources: ["juno", "rafe"], busy })).toEqual({ start: at(10, 10), end: at(10, 11), resource: "rafe" });
  });

  it("works around busy times", () => {
    const busy = () => [span("a", 10, 8, 9), span("b", 10, 9, 11.5), span("c", 10, 12, 13)];
    expect(workNextFree({ minutes: 30, from: at(10, 8), resources: ["juno"], busy })?.start).toEqual(at(10, 11, 30));
    expect(workNextFree({ minutes: 60, from: at(10, 8), resources: ["juno"], busy })?.start).toEqual(at(10, 13));
  });

  it("returns null past the horizon or with nothing to book", () => {
    const always = () => [{ start: at(1, 0), end: at(31, 0) }];
    expect(workNextFree({ minutes: 60, from: at(10, 9), resources: ["juno"], busy: always })).toBeNull();
    expect(workNextFree({ minutes: 60, from: at(10, 9), resources: ["juno"], busy: none, closedDays: [0, 1, 2, 3, 4, 5, 6] })).toBeNull();
    expect(workNextFree({ minutes: 60, from: at(10, 9), resources: [], busy: none })).toBeNull();
    expect(workNextFree({ minutes: 0, from: at(10, 9), resources: ["juno"], busy: none })).toBeNull();
    // A day's horizon from 7 PM reaches no further than the next evening.
    expect(workNextFree({ minutes: 60, from: at(10, 19, 30), resources: ["juno"], busy: none, days: 0.5 })).toBeNull();
  });
});

describe("workAgo", () => {
  const now = at(10, 11);

  it("counts minutes, then hours on the same day", () => {
    expect(workAgo(new Date(+now - 20_000), now)).toBe("Just now");
    expect(workAgo(at(10, 10, 48), now)).toBe("12m ago");
    expect(workAgo(at(10, 8), now)).toBe("3h ago");
    expect(workAgo(at(10, 0, 30), now)).toBe("10h ago");
  });

  it("names yesterday, then the weekday within a week, then the date", () => {
    expect(workAgo(at(9, 22), now)).toBe("Yesterday");
    expect(workAgo(at(7, 9), now)).toBe("Mon");
    expect(workAgo(at(4, 9), now)).toBe("Fri");
    expect(workAgo(at(3, 9), now)).toBe("Dec 3");
    expect(workAgo(new Date(2026, 9, 28, 9), now)).toBe("Oct 28");
  });
});

describe("workDayLabel", () => {
  it("says Today and Yesterday, then the full weekday and date", () => {
    const now = at(10, 11);
    expect(workDayLabel(at(10, 0, 5), now)).toBe("Today");
    expect(workDayLabel(at(9, 23, 59), now)).toBe("Yesterday");
    expect(workDayLabel(at(7, 9), now)).toBe("Monday, Dec 7");
  });
});
