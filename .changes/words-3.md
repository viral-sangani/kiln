## Added

- Appointment calendar and Planner calendar take `labels`: every word they write, shown or read aloud, including announcements, the booking dialog's, and the words of the Select, Date picker and Time picker inside the booking dialog.
- Appointment calendar and Planner calendar take `locale` (default "en-US") for weekdays, months, times, ranges and prices; times follow its clock unless Planner's `hour24` says otherwise. Appointment calendar also takes `weekStartsOn`, which defaults to the locale's first day of the week when a `locale` is given, and to Monday without one, as before.
- Appointment calendar and Planner calendar work right to left: the time gutter, bookings, panels and arrows mirror, and the arrow keys follow the writing direction.

## Fixed

- Appointment calendar and Planner calendar: times and prices rendered on a server now match the browser's, which writes different invisible spaces.
