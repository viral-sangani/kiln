# Combobox

Liquid Glass theme · Choice · primitive · ported from UI Stacks (MIT)

A searchable select that filters grouped options as you type, matching details and keywords too.

```tsx
import { Combobox } from "@kilnui/react/glass";
```

Search words: select, dropdown, autocomplete, typeahead, searchable select, picker, listbox.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Combobox, type ComboboxGroup } from "@kilnui/react/glass";
import { Globe } from "lucide-react";
import { useState } from "react";

/* Combobox: a grouped time zone picker that searches cities and abbreviations too. */
const TIME_ZONES: ComboboxGroup[] = [
  {
    label: "Americas",
    options: [
      { value: "America/Los_Angeles", label: "Pacific Time", description: "Los Angeles, Vancouver", meta: "GMT-8", keywords: ["PST", "PDT", "Seattle", "San Francisco"] },
      { value: "America/Denver", label: "Mountain Time", description: "Denver, Calgary", meta: "GMT-7", keywords: ["MST", "MDT", "Salt Lake City"] },
      { value: "America/Chicago", label: "Central Time", description: "Chicago, Mexico City", meta: "GMT-6", keywords: ["CST", "CDT", "Dallas", "Houston"] },
      { value: "America/New_York", label: "Eastern Time", description: "New York, Toronto", meta: "GMT-5", keywords: ["EST", "EDT", "Boston", "Miami"] },
      { value: "America/Sao_Paulo", label: "Brasília Time", description: "São Paulo, Rio de Janeiro", meta: "GMT-3", keywords: ["BRT"] },
    ],
  },
  {
    label: "Europe and Africa",
    options: [
      { value: "Europe/London", label: "Greenwich Mean Time", description: "London, Dublin, Lisbon", meta: "GMT+0", keywords: ["UTC", "GMT", "BST"] },
      { value: "Europe/Berlin", label: "Central European Time", description: "Berlin, Paris, Madrid", meta: "GMT+1", keywords: ["CET", "CEST", "Amsterdam", "Rome"] },
      { value: "Europe/Athens", label: "Eastern European Time", description: "Athens, Helsinki, Cairo", meta: "GMT+2", keywords: ["EET", "EEST", "Bucharest"] },
      { value: "Africa/Nairobi", label: "East Africa Time", description: "Nairobi, Addis Ababa", meta: "GMT+3", keywords: ["EAT"] },
    ],
  },
  {
    label: "Asia and Pacific",
    options: [
      { value: "Asia/Dubai", label: "Gulf Standard Time", description: "Dubai, Abu Dhabi", meta: "GMT+4", keywords: ["GST", "Muscat"] },
      { value: "Asia/Kolkata", label: "India Standard Time", description: "Mumbai, Bengaluru, Delhi", meta: "GMT+5:30", keywords: ["IST", "Kolkata", "Chennai"] },
      { value: "Asia/Singapore", label: "Singapore Time", description: "Singapore", meta: "GMT+8", keywords: ["SGT"] },
      { value: "Asia/Tokyo", label: "Japan Standard Time", description: "Tokyo, Osaka", meta: "GMT+9", keywords: ["JST", "Sapporo"] },
      { value: "Australia/Sydney", label: "Australian Eastern Time", description: "Sydney, Melbourne", meta: "GMT+11", keywords: ["AEST", "AEDT", "Canberra"] },
      { value: "Pacific/Auckland", label: "New Zealand Time", description: "Auckland, Wellington", meta: "GMT+13", keywords: ["NZST", "NZDT"] },
    ],
  },
];

/** The weekly stand-up, at 15:00 UTC. */
const STANDUP = Date.UTC(2027, 2, 9, 15);

export default function ComboboxDemo() {
  const [zone, setZone] = useState("America/New_York");
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(STANDUP);
  return (
    <div className="w-full max-w-xs">
      <Combobox
        label="Time zone"
        icon={<Globe />}
        options={TIME_ZONES}
        value={zone}
        onValueChange={setZone}
        hint={`The weekly stand-up is at ${time} there.`}
      />
    </div>
  );
}
```

## API

### Combobox

A text field that filters a list of options as you type, for lists too long to scan: time zones, countries,
airports. ↑ ↓ PageUp PageDown move, Enter picks, Escape closes and then clears the search. Other input props go to
the text field; className goes to the wrapper.

`Combobox(props: ComboboxProps)`. Defaults: `defaultOpen = false`, `size = "md"`, `disabled = false`, `listMaxHeight = 300`, `className = ""`.

```ts
export interface ComboboxProps extends NativeInput {
  /** Options, or groups of options with a heading. */
  options: (ComboboxOption | ComboboxGroup)[];
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled; a form reset goes back to it. */
  defaultValue?: string;
  /** Called with the picked option's value. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text above the field that names it. Without one, pass aria-label. */
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /** Glyph at the start of the field, 16 px. */
  icon?: ReactNode;
  /** Shown when nothing matches; gets the typed text. Default `labels.noMatches`. */
  emptyText?: (query: string) => ReactNode;
  /** Height and text size, matching Input and Select. */
  size?: ComboboxSize;
  /** Posts the picked value under this name. A disabled field posts nothing. */
  name?: string;
  /** Stops the form from being sent until something is picked. */
  required?: boolean;
  /** The list's max height in px before it scrolls. Default 300. */
  listMaxHeight?: number;
  /** Words to replace, e.g. `{ placeholder: "Suchen", results: "{count} Treffer" }`. */
  labels?: Partial<ComboboxLabels>;
  /** Wrapper class (label, field and message). */
  className?: string;
}
```

### Also exported

```ts
/** Every word Combobox writes itself. `{count}` and `{query}` are filled in. */
const comboboxLabels = {
  placeholder: "Search",
  showOptions: "Show options",
  hideOptions: "Hide options",
  noMatches: "No matches for “{query}”",
  oneResult: "{count} result",
  results: "{count} results",
}
```

### Types

```ts
export interface ComboboxOption {
  value: string;
  label: string;
  /** A muted line under the label. */
  description?: string;
  /** Right-aligned text, such as a GMT offset, a count or a code. */
  meta?: string;
  /** Extra words that should match the search (abbreviations, other cities). */
  keywords?: string[];
  icon?: ReactNode;
  disabled?: boolean;
}

export interface ComboboxGroup {
  label: string;
  options: ComboboxOption[];
}

export type ComboboxLabels = typeof comboboxLabels;

export type ComboboxSize = "sm" | "md" | "lg" | "xl";
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/combobox. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/combobox.tsx`.
