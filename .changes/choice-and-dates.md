## Fixed

- Date ranges and times are written with plain spaces, so a DateRangePicker or TimePicker with a value no longer fails hydration when the page is built on a server. New helpers `sameSpaces`, `formatDate` and `formatRangeWith` in `core/dates` do the same for your own formats.
