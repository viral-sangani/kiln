import { Calendar, DatePicker, DateRangePicker, TimePicker, type DateRangePickerValue } from "@kiln/ui/porcelain";
import { useState } from "react";
import type { Demo } from "../types";

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

/* Calendar: a booking calendar for a two-week window, closed on Sundays. */

const longDate = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

function CalendarDemo() {
  const [today] = useState(() => dayFromToday());
  const [day, setDay] = useState<Date | null>(() => dayFromToday(2));
  return (
    <div className="flex flex-col items-center gap-3">
      <Calendar
        value={day}
        onValueChange={setDay}
        min={today}
        max={dayFromToday(13)}
        isDateDisabled={(d) => d.getDay() === 0}
        showToday
        aria-label="Pickup day"
        className="rounded-panel bg-panel p-3 shadow-control"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {day ? `Pickup on ${longDate.format(day)}` : "Pick a day for pickup"}
      </p>
    </div>
  );
}

/* Date picker: a delivery date on a checkout form, weekdays only from tomorrow. */

function DatePickerDemo() {
  const [delivery, setDelivery] = useState<Date | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <DatePicker
        label="Delivery date"
        hint="We deliver Monday to Friday."
        value={delivery}
        onValueChange={setDelivery}
        min={dayFromToday(1)}
        max={dayFromToday(60)}
        isDateDisabled={isWeekend}
        format={{ weekday: "short", month: "short", day: "numeric" }}
        name="delivery"
      />
      <DatePicker label="Date of birth" size="sm" max={dayFromToday()} placeholder="Month, day, year" />
    </div>
  );
}

/* Date range picker: the period of a sales report, with presets and no future days. */

const count = new Intl.NumberFormat("en-US");

function DateRangePickerDemo() {
  const [period, setPeriod] = useState<DateRangePickerValue | null>(() => ({ from: dayFromToday(-6), to: dayFromToday() }));
  const days = period ? Math.round((period.to.getTime() - period.from.getTime()) / 86_400_000) + 1 : 0;
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <DateRangePicker label="Report period" value={period} onValueChange={setPeriod} max={dayFromToday()} name="period" />
      <p className="text-label text-ink-muted" aria-live="polite">
        {period ? `${count.format(days * 38)} orders across ${days} ${days === 1 ? "day" : "days"}` : "Showing all orders"}
      </p>
    </div>
  );
}

/* Time picker: an appointment slot from a list, and a reminder set in columns. */

const BOOKED = ["10:30", "11:00", "14:00"];

function TimePickerDemo() {
  const [slot, setSlot] = useState<string | null>("09:30");
  const [reminder, setReminder] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <TimePicker
        label="Appointment"
        hint="Every half hour, 9 AM to 5 PM. Struck-out times are booked."
        value={slot}
        onValueChange={setSlot}
        step={30}
        min="09:00"
        max="17:00"
        isTimeDisabled={(time) => BOOKED.includes(time)}
        name="appointment"
      />
      <TimePicker label="Daily reminder" view="columns" step={5} value={reminder} onValueChange={setReminder} placeholder="No reminder" />
    </div>
  );
}

export const dateTimeDemos: Demo[] = [
  {
    slug: "calendar",
    name: "Calendar",
    category: "date-time",
    origin: "ported",
    summary: "A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.",
    keywords: ["calendar", "month view", "date grid", "day picker", "react-day-picker", "booking calendar", "range calendar"],
    render: () => <CalendarDemo />,
  },
  {
    slug: "date-picker",
    name: "Date picker",
    category: "date-time",
    origin: "ported",
    summary: "A form field that opens a calendar in a popover to pick one day, with a label, hint, error and clear button.",
    keywords: ["date picker", "datepicker", "date input", "date field", "calendar popover", "birthday", "due date"],
    render: () => <DatePickerDemo />,
  },
  {
    slug: "date-range-picker",
    name: "Date range picker",
    category: "date-time",
    origin: "ported",
    summary: "A field that opens two months and presets such as Last 7 days to pick a start and end date, then Apply.",
    keywords: ["date range", "range picker", "from to dates", "report period", "presets", "check-in check-out", "analytics filter"],
    render: () => <DateRangePickerDemo />,
  },
  {
    slug: "time-picker",
    name: "Time picker",
    category: "date-time",
    origin: "ported",
    summary: "A field that opens a list of times, or hour and minute columns, with a step, earliest and latest times and booked slots.",
    keywords: ["time picker", "time select", "clock", "appointment slots", "hour minute", "AM PM", "schedule"],
    render: () => <TimePickerDemo />,
  },
];
