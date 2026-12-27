## Breaking

- ExpandingSearch is gone: write `<SearchInput collapsible>`. Its `/` shortcut became ⌘ or Ctrl with a letter (`shortcut="k"`), and `variant="field" | "surface"` became `"filled" | "outline"`.
- QuantityStepper is gone: write `<NumberInput variant="pill">`, with `onRemove` for the remove button at the minimum.
- SearchInput's `ref` is now the input element, as Input's is, instead of a handle with `focus`, `setOpen` and `setActive`. It takes every native input prop, and `recentLabel` moved to `labels.recent`.
- NumberInput can be emptied: `value`, `defaultValue` and `onValueChange` take `number | null`. Write `onValueChange={(n) => setCount(n ?? 0)}` where you need a number.
- NumberInput's `md` is 36 px tall, as Input's; the old 40 px is `size="lg"`.
- In a percent NumberInput (`formatOptions={{ style: "percent" }}`), the default `step` is 0.01 (one percent).

## Added

- `size` (`sm`, `md`, `lg`) on CurrencyInput, ChipInput and OtpInput (which also has `xl`, its default), and `lg` on NumberInput and SearchInput.
- `name`, `form` and `required` on ChipInput; `form` and `required` on NumberInput, OtpInput and CurrencyInput; `currencyName` on CurrencyInput to post the currency code.
- `labels` on SearchInput, NumberInput, CurrencyInput, OtpInput and ChipInput, for every word they show or say; `locale` on SearchInput for the result count.
- SearchInput shows a result count (`results`), and has `variant` (`outline`, `filled`, `ghost`).
- NumberInput, OtpInput and ChipInput take native props and a `ref`.

## Fixed

- Input, Textarea, PasswordInput and SearchInput leave the field to the browser unless `value` is passed, so react-hook-form's `register`, `reset()` and `setValue()`, autofill and a form reset show in the field, and the clear button, the counter and the height follow what is really in it. Clearing runs `onChange`, so a form library hears it.
- A caller's `ref` no longer breaks CurrencyInput, which kept losing digits.
- CurrencyInput keeps a minus sign, and posts a plain number (1234.50) instead of the formatted text.
- NumberInput reads typed numbers in the locale's own marks (2,75 in German), and typing 60 in a percent field gives 60%, not 6,000%.
- NumberInput, OtpInput, CurrencyInput and ChipInput post nothing while disabled, and go back to their default on a form reset, including after a React form action.
- ChipInput adds what was typed on Enter, not the first suggestion, unless one was picked with the arrow keys; its remove buttons catch the pointer over 24 px.
