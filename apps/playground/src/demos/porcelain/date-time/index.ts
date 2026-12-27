import type { DemoEntry } from "../../types";

export default [
  {
    slug: "calendar",
    name: "Calendar",
    origin: "ported",
    summary: "A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.",
    keywords: ["calendar", "month view", "date grid", "day picker", "react-day-picker", "booking calendar", "range calendar"],
  },
  {
    slug: "date-picker",
    name: "Date picker",
    origin: "ported",
    summary: "A form field that opens a calendar in a popover to pick one day, with a label, hint, error and clear button.",
    keywords: ["date picker", "datepicker", "date input", "date field", "calendar popover", "birthday", "due date"],
  },
  {
    slug: "date-range-picker",
    name: "Date range picker",
    origin: "ported",
    summary: "A field that opens two months and presets such as Last 7 days to pick a start and end date, then Apply.",
    keywords: ["date range", "range picker", "from to dates", "report period", "presets", "check-in check-out", "analytics filter"],
  },
  {
    slug: "time-picker",
    name: "Time picker",
    origin: "ported",
    summary: "A field that opens a list of times, or hour and minute columns, with a step, earliest and latest times and booked slots.",
    keywords: ["time picker", "time select", "clock", "appointment slots", "hour minute", "AM PM", "schedule"],
  },
] satisfies DemoEntry[];
