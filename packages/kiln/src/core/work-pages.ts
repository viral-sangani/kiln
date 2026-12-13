/*!
 * Kiln · core · helpers for the work page blocks (week dashboard, dispatch board, appointment calendar).
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/calendars/two/scheduler.tsx
 * (the next free slot) and dashboard-pages/thirteen/new-visit.tsx (the clash check) @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: pure functions shared by the blocks, with the busy times, step and search horizon as arguments;
 * candidate starts count from local midnight; the relative times for activity rows are Kiln's own.
 */

// Tested in packages/kiln/test/work-pages.test.ts.

/** Anything with a start and an end: a visit, an appointment, a booked block. */
export interface WorkSpan {
  start: Date;
  end: Date;
}

/**
 * The first of `items` that overlaps `start` to `end`, skipping the one whose id is `ignore` (the item being edited).
 * Touching ends do not clash: 9:00–10:00 and 10:00–11:00 sit side by side. Filter `items` to one person first.
 */
export function workClash<T extends WorkSpan & { id: string }>(items: readonly T[], start: Date, end: Date, ignore?: string): T | undefined {
  return items.find((item) => item.id !== ignore && +item.start < +end && +item.end > +start);
}

export interface WorkNextFreeOptions {
  /** How long the slot must be, in minutes. */
  minutes: number;
  /** Search from here; the first candidate is this time rounded up to the step. */
  from: Date;
  /** Who can take it, in order of preference. */
  resources: readonly string[];
  /** What each resource already has booked. */
  busy: (resource: string) => readonly WorkSpan[];
  /** The hour the day opens: the slot starts at or after it (default 8). */
  openHour?: number;
  /** The hour the day closes: the slot ends by it (default 20). */
  closeHour?: number;
  /** Weekdays with no slots, 0 for Sunday (default none). */
  closedDays?: readonly number[];
  /** Minutes between candidate starts, counted from midnight (default 30). */
  step?: number;
  /** How many days ahead to look (default 14). */
  days?: number;
}

/**
 * The earliest slot of `minutes` inside opening hours, on an open day, that one of `resources` has free: the first
 * resource in order wins a tie. Null when nothing is free within the horizon.
 */
export function workNextFree({ minutes, from, resources, busy, openHour = 8, closeHour = 20, closedDays = [], step = 30, days = 14 }: WorkNextFreeOptions): { start: Date; end: Date; resource: string } | null {
  if (!resources.length || minutes <= 0 || step <= 0) return null;
  // Candidates sit on the step counted from local midnight, so 30-minute slots land on :00 and :30 in any time zone.
  const midnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const into = (+from - +midnight) / 60_000;
  const last = into + days * 24 * 60;
  for (let offset = Math.ceil(into / step) * step; offset < last; offset += step) {
    const start = new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate(), 0, offset);
    const end = new Date(+start + minutes * 60_000);
    const startsAt = start.getHours() * 60 + start.getMinutes();
    const endsAt = end.getHours() * 60 + end.getMinutes();
    // A slot may end exactly at midnight (a 24:00 close); anything later crosses into the next day.
    const atMidnight = endsAt === 0 && end.toDateString() !== start.toDateString() && minutes <= 24 * 60;
    const sameDay = start.toDateString() === end.toDateString() || atMidnight;
    if (closedDays.includes(start.getDay()) || startsAt < openHour * 60 || !sameDay || (atMidnight ? 24 * 60 : endsAt) > closeHour * 60) continue;
    const resource = resources.find((r) => !busy(r).some((b) => +b.start < +end && +b.end > +start));
    if (resource) return { start, end, resource };
  }
  return null;
}

const dayStamp = (d: Date) => +new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (earlier: Date, later: Date) => Math.round((dayStamp(later) - dayStamp(earlier)) / 86_400_000);

/** "Just now", "12m ago", "3h ago", "Yesterday", "Mon", then "Oct 28": how long ago `at` was, for activity rows. */
export function workAgo(at: Date, now: Date): string {
  const minutes = Math.floor((+now - +at) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const days = daysBetween(at, now);
  if (days === 0) return `${Math.floor(minutes / 60)}h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return at.toLocaleDateString("en-US", { weekday: "short" });
  return at.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The heading a day's activity sits under: "Today", "Yesterday", then "Monday, Nov 9". */
export function workDayLabel(at: Date, now: Date): string {
  const days = daysBetween(at, now);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return at.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}
