# Morph select

Liquid Glass theme · Choice · component · ported from Arc (MIT)

A select whose closed field grows into its own list in place, with search once the list gets long.

```tsx
import { MorphSelect } from "@kiln/ui/glass";
```

Search words: select, dropdown, morphing select, expanding picker, listbox, animated select, searchable select.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { MorphSelect, type MorphSelectGroup, type MorphSelectOption } from "@kiln/ui/glass";
import { CircleCheck, CircleX, Mail, PenLine, Timer } from "lucide-react";
import { useState } from "react";

/* Morph select: an invoice's status, a short list that opens in place, and its currency, a long grouped list with a
   search field. The surface floats over what is below it, so the demo leaves room for it. */
const INVOICE_STATUSES: MorphSelectOption[] = [
  { value: "draft", label: "Draft", icon: <PenLine /> },
  { value: "scheduled", label: "Scheduled", icon: <Timer />, meta: "Jan 2" },
  { value: "sent", label: "Sent", icon: <Mail /> },
  { value: "paid", label: "Paid", icon: <CircleCheck /> },
  { value: "void", label: "Void", icon: <CircleX /> },
];

const CURRENCIES: MorphSelectGroup[] = [
  {
    label: "Common",
    options: [
      { value: "USD", label: "US dollar", meta: "USD", keywords: "United States America" },
      { value: "EUR", label: "Euro", meta: "EUR", keywords: "Europe Germany France Spain Italy Netherlands" },
      { value: "GBP", label: "British pound", meta: "GBP", keywords: "United Kingdom sterling" },
      { value: "JPY", label: "Japanese yen", meta: "JPY", keywords: "Japan" },
    ],
  },
  {
    label: "More currencies",
    options: [
      { value: "AUD", label: "Australian dollar", meta: "AUD", keywords: "Australia" },
      { value: "CAD", label: "Canadian dollar", meta: "CAD", keywords: "Canada" },
      { value: "CHF", label: "Swiss franc", meta: "CHF", keywords: "Switzerland" },
      { value: "DKK", label: "Danish krone", meta: "DKK", keywords: "Denmark" },
      { value: "INR", label: "Indian rupee", meta: "INR", keywords: "India" },
      { value: "MXN", label: "Mexican peso", meta: "MXN", keywords: "Mexico" },
      { value: "NZD", label: "New Zealand dollar", meta: "NZD", keywords: "New Zealand" },
      { value: "SEK", label: "Swedish krona", meta: "SEK", keywords: "Sweden" },
      { value: "SGD", label: "Singapore dollar", meta: "SGD", keywords: "Singapore" },
    ],
  },
];

const INVOICE_TOTAL = 4820;

export default function MorphSelectDemo() {
  const [status, setStatus] = useState("sent");
  const [currency, setCurrency] = useState("EUR");
  const total = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(INVOICE_TOTAL);
  return (
    <div className="flex min-h-[26rem] w-full max-w-md flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-body font-medium text-ink">Invoice INV-2041</p>
          <p className="truncate text-label text-ink-muted">Halden Studio, due in 14 days</p>
        </div>
        <p className="shrink-0 text-body font-medium tabular-nums text-ink">{total}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <MorphSelect label="Status" options={INVOICE_STATUSES} value={status} onValueChange={setStatus} />
        <MorphSelect
          label="Currency"
          align="end"
          options={CURRENCIES}
          value={currency}
          onValueChange={setCurrency}
          searchPlaceholder="Search currencies"
        />
      </div>
    </div>
  );
}
```

## API

### MorphSelect

A select whose trigger is the list: opening grows the trigger itself into the options surface, a highlight glides
between options, and the picked label lifts out of the list and settles into the trigger as it springs to its new
width. Groups, typeahead, search for long lists (with a result count read out) and the full listbox keyboard model:
↑ ↓ Home End Page Up/Down, Enter or Space to pick, Escape to close. It grows in place over what follows, so leave it
room. For a full-width form field use Select; for free typing, Combobox.

`MorphSelect(props: MorphSelectProps)`. Defaults: `hideLabel = false`, `defaultValue = ""`, `defaultOpen = false`, `placeholder = "Select"`, `searchable = "auto"`, `panelWidth = 272`, `listMaxHeight = 296`, `align = "start"`, `size = "md"`, `required = false`, `disabled = false`, `className = ""`.

```ts
export interface MorphSelectProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** Names the field, shown above it and read as the trigger's and the list's name, e.g. "Time zone". */
  label: string;
  /** Keep the label for screen readers only, e.g. in a toolbar where the value says enough. */
  hideLabel?: boolean;
  /** Options, or groups of options under a heading. */
  options: (MorphSelectOption | MorphSelectGroup)[];
  /** Controlled value; "" shows the placeholder. */
  value?: string;
  /** Starting value when uncontrolled, e.g. "utc". */
  defaultValue?: string;
  /** Called with the picked value and its option, e.g. (zone) => setZone(zone). */
  onValueChange?: (value: string, option: MorphSelectOption) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Shown while nothing is picked, e.g. "Pick a zone". */
  placeholder?: string;
  /** A search field takes the trigger's place while open. "auto" turns it on above eight options. */
  searchable?: boolean | "auto";
  /** The search field's placeholder. Defaults to the picked option's label. */
  searchPlaceholder?: string;
  /** The open surface's width in px, e.g. 300. It is never narrower than the trigger. */
  panelWidth?: number;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** Which edge stays put while the surface grows: "end" for a field at the right of a toolbar. */
  align?: "start" | "end";
  /** Trigger height: 32 px (sm) or 36 px (md). */
  size?: MorphSelectSize;
  /** Adds a hidden input so the value posts with a form, e.g. "timezone". */
  name?: string;
  /** Marks the field as required for screen readers. Check the value yourself before submitting. */
  required?: boolean;
  /** Dims the field and stops it opening. */
  disabled?: boolean;
}
```

### Types

```ts
export interface MorphSelectOption {
  /** What the field holds and posts, e.g. "europe-berlin". */
  value: string;
  /** What people read, e.g. "Berlin". Typeahead and search match it. */
  label: string;
  /** A 16 px icon or a 20 px avatar before the label, in the list and in the trigger. */
  icon?: ReactNode;
  /** A short trailing detail in tabular figures, e.g. "UTC+1" or "12". */
  meta?: string;
  /** More words that find this option when searching, e.g. "germany cet". */
  keywords?: string;
  /** Shown dimmed and skipped by the keys. */
  disabled?: boolean;
}

export interface MorphSelectGroup {
  /** A heading that also names the group, e.g. "Europe". */
  label: string;
  /** The group's options. */
  options: MorphSelectOption[];
}

export type MorphSelectSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/morph-select.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/morph-select` in the playground.
