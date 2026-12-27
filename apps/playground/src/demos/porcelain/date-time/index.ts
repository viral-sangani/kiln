import type { DemoEntry } from "../../types";

export default [
  {
    slug: "calendar",
    name: "Calendar",
    origin: "ported",
    summary: "A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.",
    keywords: ["calendar", "month view", "date grid", "day picker", "react-day-picker", "booking calendar", "range calendar", "availability"],
  },
  {
    slug: "date-picker",
    name: "Date picker",
    origin: "ported",
    summary: "A form field that opens a calendar to pick one day, with limits, days that can't be picked, a hint and a clear button.",
    keywords: ["date picker", "datepicker", "date input", "date field", "calendar popover", "birthday", "due date"],
  },
  {
    slug: "date-range-picker",
    name: "Date range picker",
    origin: "ported",
    summary: "A field for a start and end date, such as a trip or a report period: two months side by side, optional presets, then Apply.",
    keywords: ["date range", "range picker", "from to dates", "report period", "presets", "check-in check-out", "analytics filter"],
  },
  {
    slug: "time-picker",
    name: "Time picker",
    origin: "ported",
    summary: "A field for one time of day: pick it from a list or hour and minute columns, or type it into hour and minute boxes, with a step, limits and times that are taken.",
    keywords: ["time picker", "time input", "time field", "time select", "clock", "appointment slots", "hour minute", "AM PM", "typed time"],
  },
] satisfies DemoEntry[];
