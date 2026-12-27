## Breaking

- Rating: the words per star moved from `labels` to `levels`; `labels` now holds the words Rating writes itself, and `countLabel="reviews"` is `labels={{ count: "{count} reviews" }}`. A rating of 0 posts "" instead of "0".
- MorphSelect is gone: use `<Select opening="morph">`, which takes the same props plus Select's `hint`, `error`, sizes up to `xl` and `labels`. Its default placeholder is now Select's "Choose…".
- Select's `onValueChange` also gets the picked option, and is no longer called when the same option is picked again.
- TimeInput is gone: use `<TimePicker typeable>`, which has the same hour and minute boxes and opens the picker's list or columns as suggestions.
- Checkbox without `checked` no longer keeps React state: the native box holds it, as a plain check box does. Read it in `onCheckedChange` or from the form.

- ToggleGroup and FilterChips are 32, 36 and 40 px tall at sm, md and lg, as Button is (they were 36 and 40, and 28 and 32); ColorSwatches' sm and lg swatches are 32 and 40 px.

## Added

- Combobox takes `size` (sm, md, lg, xl, as Input and Select), `required`, `form`, `labels` and the native props of its text field, which also gets the `ref`.
- DatePicker, DateRangePicker and TimePicker take `size="lg"` and `size="xl"`, `required` and `form`.
- Every choice and date field that posts (Switch, RadioGroup, Select, Combobox, MultiSelect, SegmentedControl, Rating, WheelPicker, Slider, RulerSlider, StepSlider, ArcPicker, ColorPicker and the date and time fields) takes `form` and goes back to its default when its form is reset. Those without a value of their own (RadioGroup, Select, Combobox, MultiSelect, Rating, Switch, the date and time fields) take `required`, which stops the form with the browser's message at the field.
- ColorPicker takes `name` and posts the colour as hex.
- Switch takes `name`, `value` (default "on") and `required`, and posts like a check box.
- MultiSelect, Rating and Combobox take `labels`; ColorSwatches takes `unavailableLabel`; Slider takes `locale`.
- Select takes `opening="morph"` (the field grows into its list in place, with search for long lists), `hideLabel` and `labels`; options take `meta` and `keywords` for it.
- TimePicker takes `typeable`: hour and minute boxes to type the time into, with the list beside them, and a message when the typed time is outside `min` and `max`.
- Calendar, DatePicker, DateRangePicker and TimePicker take `labels` for every word they write or read out; month, weekday and AM/PM names come from `locale`.
- ToggleGroup and FilterChips take `size="lg"`; RulerSlider takes `locale`.
- FilterChips takes a `ref` and the native props of its root.
- RadioGroup, Rating and StepSlider take a `ref` and the native props of their root.

## Fixed

- Checkbox, Switch, RadioGroup, TaskCheck, ChipInput, MentionInput and ShortcutRecorder: when disabled, the description or hint stays readable instead of fading with the control, since that is where the reason stands.
- Date ranges and times are written with plain spaces, so a DateRangePicker or TimePicker with a value no longer fails hydration when the page is built on a server. New helpers `sameSpaces`, `formatDate` and `formatRangeWith` in `core/dates` do the same for your own formats.
- Checkbox and TaskCheck show what react-hook-form's `register` writes, and a form reset. TaskCheck's `ref` reaches its checkbox.
- Switch posts its `name`.
- RadioGroup, Combobox and the date and time fields post nothing while disabled.
- Combobox inside a Dialog shows its list: it is portalled and placed like Select's.
- MultiSelect with `searchable={false}` moves through its options with the arrow keys, Home and End; Enter and Space pick the highlighted one instead of pressing "Select all".
- Slider with `defaultValue={40}` is typed as a number, not as `40`, and the positions it writes into the page are rounded.
- Switch, and Checkbox without a label, have 24 px targets.
- Calendar keeps its arrow keys when the caller passes a `ref`.
- Calendar's month arrows and range highlight point the right way in a right-to-left layout.
- SegmentedControl's, Rating's and ToggleGroup's arrow keys follow a right-to-left layout, and ToggleGroup's joined fills sit the right way round in one.
- ToggleGroup keeps its keyboard when the caller passes a `ref`.
- Select's list never runs past the edge of a phone: long descriptions wrap.
