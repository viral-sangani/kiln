// Calendar-day math for the date and time components, on plain `Date` and `Intl` only. Every date here is a local
// calendar day: functions read and build dates from the year, month and day fields, never by adding milliseconds, so a
// daylight-saving change (a 23- or 25-hour day, or a midnight that does not exist) never skips or repeats a day.

/** 0 is Sunday, 1 is Monday … 6 is Saturday, as `Date.prototype.getDay` counts. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** An inclusive span of whole days. `to` is missing while only the start has been picked. */
export interface DayRange {
  from: Date;
  to?: Date;
}

const UTC_DAY = 86_400_000;

/** The calendar day of `date`, at local midnight (or the first moment of that day, where midnight does not exist). */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The first day of the month `date` falls in. */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** The last day of the month `date` falls in. */
export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

/** `amount` calendar days later (or earlier, when negative). Safe across daylight-saving changes. */
export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

/** The same day `amount` months later, clamped to the shorter month: January 31 plus one month is February 28 (or 29). */
export function addMonths(date: Date, amount: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const last = endOfMonth(first).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), last));
}

/** A day number that grows by exactly one per calendar day, whatever the time zone does. */
const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / UTC_DAY;
const monthNumber = (date: Date) => date.getFullYear() * 12 + date.getMonth();

/** Whole calendar days from `from` to `to`: 1 for tomorrow, -1 for yesterday. Times of day are ignored. */
export function daysBetween(from: Date, to: Date): number {
  return dayNumber(to) - dayNumber(from);
}

/** Whole months from the month of `from` to the month of `to`. */
export function monthsBetween(from: Date, to: Date): number {
  return monthNumber(to) - monthNumber(from);
}

/** Orders two dates by calendar day: negative when `a` is the earlier day, 0 on the same day. */
export function compareDays(a: Date, b: Date): number {
  return dayNumber(a) - dayNumber(b);
}

export function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return Boolean(a && b && compareDays(a, b) === 0);
}

export function isSameMonth(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return Boolean(a && b && monthNumber(a) === monthNumber(b));
}

/** `date`'s day, moved inside `min` … `max` when it falls outside them. */
export function clampDay(date: Date, min?: Date | null, max?: Date | null): Date {
  if (min && compareDays(date, min) < 0) return startOfDay(min);
  if (max && compareDays(date, max) > 0) return startOfDay(max);
  return startOfDay(date);
}

/** The column `date` sits in on a calendar whose weeks start on `weekStartsOn`: 0 for the first column. */
export function weekdayColumn(date: Date, weekStartsOn: Weekday): number {
  return (date.getDay() - weekStartsOn + 7) % 7;
}

/** The first day shown on the grid of `month`: the start of the week that holds the 1st. */
export function gridStart(month: Date, weekStartsOn: Weekday): Date {
  const first = startOfMonth(month);
  return addDays(first, -weekdayColumn(first, weekStartsOn));
}

/**
 * The days of `month` as six weeks of seven, starting on `weekStartsOn`. The weeks before and after the month fill the
 * grid with outside days, and every month gets six rows, so a calendar keeps one height as it moves between months.
 */
export function monthGrid(month: Date, weekStartsOn: Weekday = 0): Date[][] {
  const start = gridStart(month, weekStartsOn);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)));
}

/** A range with its ends in order (`from` on or before `to`), both at the start of their day. */
export function normalizeRange(a: Date, b: Date): { from: Date; to: Date } {
  return compareDays(a, b) <= 0 ? { from: startOfDay(a), to: startOfDay(b) } : { from: startOfDay(b), to: startOfDay(a) };
}

/** Whether `date` falls inside `range`, ends included. A range without `to` holds only its start. */
export function isDayInRange(date: Date, range: DayRange | null | undefined): boolean {
  if (!range) return false;
  const to = range.to ?? range.from;
  return compareDays(date, range.from) >= 0 && compareDays(date, to) <= 0;
}

/** How many days `range` covers, ends included: 1 for a single day. */
export function rangeLength(range: DayRange): number {
  return daysBetween(range.from, range.to ?? range.from) + 1;
}

/** Whether any day from `from` to `to` (inclusive, in either order) matches `isBlocked`. */
export function rangeHasBlockedDay(a: Date, b: Date, isBlocked: (date: Date) => boolean): boolean {
  const { from, to } = normalizeRange(a, b);
  for (let day = from; compareDays(day, to) <= 0; day = addDays(day, 1)) if (isBlocked(day)) return true;
  return false;
}

const pad = (n: number, size = 2) => String(n).padStart(size, "0");

/** "2026-03-09": the local calendar day, as forms and date inputs post it. */
export function toISODate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "2026-03-09" as that local day; null when it is not a real date ("2026-02-30", "", "soon"). */
export function parseISODate(text: string | null | undefined): Date | null {
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec((text ?? "").trim());
  if (!hit) return null;
  const [y, m, d] = [Number(hit[1]), Number(hit[2]) - 1, Number(hit[3])];
  const date = new Date(y, m, d);
  // new Date(1, …) means 1901, and an overflowing day rolls into the next month: both are rejected.
  date.setFullYear(y);
  return date.getFullYear() === y && date.getMonth() === m && date.getDate() === d ? date : null;
}

// CLDR's first day of the week by region, for engines without Intl.Locale week info. Most regions start on Monday.
const SUNDAY_FIRST = new Set(
  "AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(" "),
);
const SATURDAY_FIRST = new Set("AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" "));

/** The first day of the week in `region` (an ISO 3166 code such as "US" or "DE"), from CLDR. */
export function weekStartOfRegion(region: string | undefined): Weekday {
  const r = region?.toUpperCase();
  if (!r) return 0;
  return SUNDAY_FIRST.has(r) ? 0 : SATURDAY_FIRST.has(r) ? 6 : 1;
}

type WeekInfo = { firstDay?: number };
type LocaleWithWeek = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };

/** The first day of the week for a BCP 47 locale: 0 (Sunday) for "en-US", 1 (Monday) for "en-GB" or "de", 6 for "ar-EG". */
export function weekStartOf(locale: string): Weekday {
  try {
    const loc = new Intl.Locale(locale) as LocaleWithWeek;
    const info = typeof loc.getWeekInfo === "function" ? loc.getWeekInfo() : loc.weekInfo;
    // Intl counts 1 (Monday) to 7 (Sunday).
    if (info?.firstDay) return (info.firstDay % 7) as Weekday;
    return weekStartOfRegion(loc.maximize().region);
  } catch {
    return 0;
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();
/** A cached `Intl.DateTimeFormat`: building one is slow, and calendars format dozens of days per render. */
export function dateFormat(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = formatters.get(key);
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(locale, options)));
  return f;
}

const numberFormatters = new Map<string, Intl.NumberFormat>();
/** A day or year number in the locale's digits: "9" in English, "٩" in Egyptian Arabic. */
export function formatNumber(n: number, locale: string, grouping = false): string {
  const key = `${locale}|${grouping}`;
  let f = numberFormatters.get(key);
  if (!f) numberFormatters.set(key, (f = new Intl.NumberFormat(locale, { useGrouping: grouping })));
  return f.format(n);
}

/** The seven weekday names in calendar order, starting on `weekStartsOn`: short ("Mon") and long ("Monday"). */
export function weekdayNames(locale: string, weekStartsOn: Weekday): { short: string; long: string }[] {
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(2023, 0, 1 + ((weekStartsOn + i) % 7));
    return { short: formatDate(day, locale, { weekday: "short" }), long: formatDate(day, locale, { weekday: "long" }) };
  });
}

/** The twelve month names: short ("Mar") and long ("March"). */
export function monthNames(locale: string): { short: string; long: string }[] {
  return Array.from({ length: 12 }, (_, m) => {
    const day = new Date(2023, m, 1);
    return { short: formatDate(day, locale, { month: "short" }), long: formatDate(day, locale, { month: "long" }) };
  });
}

// Every kind of space Intl may write: no-break, figure, thin, hair, narrow no-break and the rest of Unicode's spaces.
const SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;

/**
 * Text from `Intl` with every space as a plain one. Engines disagree about spaces: Node writes "Mar 3 – 9" and
 * "4:30 PM" with thin and narrow no-break spaces where Chrome writes plain ones, so a page built on a server would not
 * match the browser's. Pass anything `Intl` formats for the page through this.
 */
export function sameSpaces(text: string): string {
  return text.replace(SPACES, " ");
}

/** `date` in a cached format, with plain spaces, so a server and a browser write the same text. */
export function formatDate(date: Date | number, locale: string, options: Intl.DateTimeFormatOptions): string {
  return sameSpaces(dateFormat(locale, options).format(date));
}

/**
 * The span from `from` to `to` in `format`, as the locale writes ranges ("Mar 3 – 9, 2026"), with plain spaces.
 * For a format of your own, such as one with a `timeZone`; `formatDayRange` covers local calendar days.
 */
export function formatRangeWith(format: Intl.DateTimeFormat, from: Date | number, to: Date | number): string {
  const withRange = format as Intl.DateTimeFormat & { formatRange?: (a: Date | number, b: Date | number) => string };
  return sameSpaces(typeof withRange.formatRange === "function" ? withRange.formatRange(from, to) : `${format.format(from)} – ${format.format(to)}`);
}

/**
 * "Mar 3 – 9, 2026", "Mar 3 – Apr 2, 2026" or "Mar 3, 2026" for a one-day range, in the locale's own style, with
 * plain spaces, so a server and a browser write the same text.
 */
export function formatDayRange(range: { from: Date; to: Date }, locale: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }): string {
  const f = dateFormat(locale, options);
  if (isSameDay(range.from, range.to)) return sameSpaces(f.format(range.from));
  return formatRangeWith(f, range.from, range.to);
}

// ---- Times of day ("HH:MM", 24-hour), shared by the time picker ----

/** "16:30" → 990 minutes after midnight, or null when it is not a time of day. */
export function minutesOfDay(text: string | null | undefined): number | null {
  const hit = /^(\d{1,2}):(\d{2})$/.exec((text ?? "").trim());
  if (!hit) return null;
  const [h, m] = [Number(hit[1]), Number(hit[2])];
  return h < 24 && m < 60 ? h * 60 + m : null;
}

/** 990 → "16:30". Wraps past midnight, so 1440 is "00:00". */
export function timeOfDay(minutes: number): string {
  const t = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

/** Every `step` minutes from `min` to `max` (inclusive), as minutes after midnight, aligned to the step from midnight. */
export function timeSlots(step: number, min = 0, max = 1439): number[] {
  const every = Math.max(1, Math.round(step));
  const out: number[] = [];
  for (let t = Math.ceil(Math.max(0, min) / every) * every; t <= Math.min(1439, max); t += every) out.push(t);
  return out;
}

/** "4:30 PM" or "16:30" for 990 minutes after midnight, in the locale's own style. */
export function formatTimeOfDay(minutes: number, locale: string, hourCycle: 12 | 24): string {
  const t = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return formatDate(new Date(2023, 0, 1, Math.floor(t / 60), t % 60), locale, { hour: hourCycle === 12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: hourCycle === 12 ? "h12" : "h23" });
}

/** The clock a locale writes times with: 12 for "4:30 PM" (en-US, en-IN), 24 for "16:30" (en-GB, de-DE, ja-JP). */
export function localeHourCycle(locale: string): 12 | 24 {
  try {
    const cycle = dateFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return cycle === "h11" || cycle === "h12" ? 12 : 24;
  } catch {
    return 12;
  }
}

/** The locale's names for the two halves of a 12-hour day, e.g. ["AM", "PM"] or ["a.m.", "p.m."]. */
export function dayPeriodNames(locale: string): [string, string] {
  const name = (h: number) =>
    dateFormat(locale, { hour: "numeric", hourCycle: "h12" })
      .formatToParts(new Date(2023, 0, 1, h))
      .find((p) => p.type === "dayPeriod")?.value.replace(SPACES, " ") ?? (h < 12 ? "AM" : "PM");
  return [name(9), name(15)];
}
