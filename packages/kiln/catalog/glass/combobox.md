# Combobox

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

A searchable select that filters grouped options as you type, matching details and keywords too.

```tsx
import { Combobox } from "@kiln/ui/glass";
```

Search words: select, dropdown, autocomplete, typeahead, searchable select, picker, listbox.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Combobox, type ComboboxGroup } from "@kiln/ui/glass";
import { Globe } from "lucide-react";
import { useEffect, useState } from "react";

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
      { value: "Australia/Sydney", label: "Australian Eastern Time", description: "Sydney, Melbourne", meta: "GMT+10", keywords: ["AEST", "AEDT", "Canberra"] },
      { value: "Pacific/Auckland", label: "New Zealand Time", description: "Auckland, Wellington", meta: "GMT+12", keywords: ["NZST", "NZDT"] },
    ],
  },
];

/** The current time, refreshed often enough for a clock that shows minutes. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export default function ComboboxDemo() {
  const [zone, setZone] = useState("America/New_York");
  const now = useNow();
  const time = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(now);
  return (
    <div className="w-full max-w-xs">
      <Combobox
        label="Time zone"
        icon={<Globe />}
        options={TIME_ZONES}
        value={zone}
        onValueChange={setZone}
        hint={`It's ${time} there now. Meetings and reminders follow this zone.`}
      />
    </div>
  );
}
```

## API

### Combobox

`Combobox(props: ComboboxProps)`. Defaults: `defaultOpen = false`, `placeholder = "Search"`, `` emptyText = (q) => `No matches for “${q}”` ``, `disabled = false`, `listMaxHeight = 300`, `className = ""`.

```ts
export interface ComboboxProps {
  /** Options, or groups of options with a heading. */
  options: (ComboboxOption | ComboboxGroup)[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  placeholder?: string;
  /** Glyph at the start of the field, 16 px. */
  icon?: ReactNode;
  /** Shown when nothing matches; gets the typed text. */
  emptyText?: (query: string) => ReactNode;
  disabled?: boolean;
  /** Adds a hidden input so the value posts with a form. */
  name?: string;
  id?: string;
  "aria-label"?: string;
  /** The list's max height in px before it scrolls. Default 300. */
  listMaxHeight?: number;
  /** Wrapper class (label, field and message). */
  className?: string;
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/combobox.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/combobox` in the playground.
