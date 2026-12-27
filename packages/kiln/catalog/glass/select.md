# Select

Liquid Glass theme · Choice · component · ported from Arc (MIT)

A field that opens a list of options and shows the one picked, with groups, descriptions and form support; it can also grow into its own list in place, with search for long lists.

```tsx
import { Select } from "@kilnui/react/glass";
```

Search words: select, dropdown select, picker, native select, listbox, single select, option list, radix select, morph select, morphing select, searchable select.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Select, type SelectGroup, type SelectOption } from "@kilnui/react/glass";
import { Footprints, Mountain, Snail, Waves } from "lucide-react";
import { useState } from "react";

/* Select: booking a self-guided walk. The route and room drop a list below the field, as a form wants; the pace and the
   currency in the price line open in place (opening="morph"), and the long currency list gets a search field. */
const ROUTES: (SelectOption | SelectGroup)[] = [
  {
    label: "Alps",
    options: [
      { value: "tmb", label: "Tour du Mont Blanc", description: "11 days · 170 km · three countries", icon: <Mountain /> },
      { value: "haute-route", label: "Walker's Haute Route", description: "Full for 2027", icon: <Mountain />, disabled: true },
    ],
  },
  {
    label: "Britain",
    options: [
      { value: "whw", label: "West Highland Way", description: "8 days · 154 km · Milngavie to Fort William", icon: <Footprints /> },
      { value: "c2c", label: "Coast to Coast", description: "14 days · 309 km · St Bees to Robin Hood's Bay", icon: <Waves /> },
    ],
  },
];

const ROOMS: SelectOption[] = [
  { value: "dorm", label: "Bunk in a shared dorm" },
  { value: "twin", label: "Twin room" },
  { value: "single", label: "Single room" },
];

const PACES: SelectOption[] = [
  { value: "gentle", label: "Gentle", icon: <Snail />, meta: "12 km/day" },
  { value: "steady", label: "Steady", icon: <Footprints />, meta: "17 km/day" },
  { value: "brisk", label: "Brisk", icon: <Mountain />, meta: "24 km/day" },
];

const CURRENCIES: SelectGroup[] = [
  {
    label: "Along the routes",
    options: [
      { value: "EUR", label: "Euro", meta: "EUR", keywords: "france italy" },
      { value: "CHF", label: "Swiss franc", meta: "CHF", keywords: "switzerland" },
      { value: "GBP", label: "British pound", meta: "GBP", keywords: "sterling uk scotland" },
    ],
  },
  {
    label: "More",
    options: [
      { value: "USD", label: "US dollar", meta: "USD", keywords: "america" },
      { value: "CAD", label: "Canadian dollar", meta: "CAD", keywords: "canada" },
      { value: "AUD", label: "Australian dollar", meta: "AUD", keywords: "australia" },
      { value: "NZD", label: "New Zealand dollar", meta: "NZD", keywords: "new zealand" },
      { value: "JPY", label: "Japanese yen", meta: "JPY", keywords: "japan" },
      { value: "SEK", label: "Swedish krona", meta: "SEK", keywords: "sweden" },
    ],
  },
];

/** The walk's price in each currency: a set price list, not a conversion done on the page. */
const PRICES: Record<string, number> = { EUR: 1290, CHF: 1240, GBP: 1090, USD: 1390, CAD: 1890, AUD: 2090, NZD: 2290, JPY: 209000, SEK: 14700 };

export default function SelectDemo() {
  const [route, setRoute] = useState("tmb");
  const [room, setRoom] = useState("");
  const [pace, setPace] = useState("steady");
  const [currency, setCurrency] = useState("EUR");
  const [tried, setTried] = useState(false);
  const price = new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(PRICES[currency] ?? 0);
  return (
    <form
      className="flex min-h-[27rem] w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <Select label="Route" name="route" options={ROUTES} value={route} onValueChange={setRoute} hint="Luggage is moved between stages on every route." />
      <Select
        label="Room"
        name="room"
        options={ROOMS}
        value={room}
        onValueChange={setRoom}
        placeholder="Choose a room"
        required
        error={tried && !room ? "Choose where you'd like to sleep." : undefined}
      />
      <div className="flex items-end justify-between gap-3">
        <Select opening="morph" label="Pace" size="sm" name="pace" options={PACES} value={pace} onValueChange={setPace} />
        <Select
          opening="morph"
          label="Price in"
          size="sm"
          align="end"
          options={CURRENCIES}
          value={currency}
          onValueChange={setCurrency}
          searchPlaceholder="Search currencies"
          listMaxHeight={224}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-label text-ink-muted">
          From <span className="font-medium tabular-nums text-ink">{price}</span> a person
        </p>
        <Button type="submit" size="sm">
          Book the walk
        </Button>
      </div>
    </form>
  );
}
```

## API

### Select

A button that opens a list of options and shows the one picked, like a native select (the WAI-ARIA select-only
combobox). ↑ ↓ Home End and typing a name move through the list; Enter, Space or Tab picks; Escape closes. With
`opening="morph"` the field grows into the list in place, with a gliding highlight and search for long lists. For a
long list people type into, use Combobox; for several picks, Multi-select. Other button props and the ref go to the
field's button; className goes to the wrapper.

`Select(props: SelectProps)`.

```ts
export interface SelectProps extends NativeButton {
  /** Options, or groups of options under a heading. */
  options: (SelectOption | SelectGroup)[];
  /** Controlled value; "" shows the placeholder. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Called with the picked value and its option, e.g. `(region) => setRegion(region)`. */
  onValueChange?: (value: string, option: SelectOption) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How the list opens. "popover" (default): a list drops below the field, over the page, for forms. "morph": the
   * field itself grows into the list, in place, and the picked label settles back into it; for toolbars and compact
   * settings, sized to its value instead of its row. It grows over what follows, so leave it room; inside a dialog,
   * drawer or any box that scrolls or clips, use "popover", as the growing field can't leave its box.
   */
  opening?: "popover" | "morph";
  /** Text above the field that names it, e.g. "Region". Without one, pass aria-label. */
  label?: ReactNode;
  /** Keep the label for screen readers only, e.g. in a toolbar where the value says enough. */
  hideLabel?: boolean;
  /** Helper text under the field, e.g. "You can change this later". An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field, e.g. "Pick a region". Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked, e.g. "Choose a region". Default `labels.placeholder`. */
  placeholder?: string;
  /** Height and text size, matching Input. */
  size?: SelectSize;
  /** Posts the picked value under this name, e.g. "region". A disabled field posts nothing. */
  name?: string;
  /** Stops the form from being sent until something is picked. */
  required?: boolean;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** With `opening="morph"`: a search field takes the trigger's place while open. "auto" (default) turns it on above eight options. */
  searchable?: boolean | "auto";
  /** With `opening="morph"`: the search field's placeholder. Defaults to the picked option's label. */
  searchPlaceholder?: string;
  /** With `opening="morph"`: the open surface's width in px, e.g. 300. It is never narrower than the field. Default 272. */
  panelWidth?: number;
  /** With `opening="morph"`: which edge stays put while it grows; "end" for a field at the end of a toolbar. */
  align?: "start" | "end";
  /** Words to replace, e.g. `{ placeholder: "Wählen…", noMatches: "Nichts für „{query}“" }`. */
  labels?: Partial<SelectLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** Every word Select writes or reads out. `{label}`, `{query}` and `{count}` are filled in; the search words are for `opening="morph"`. */
const selectLabels = {
  placeholder: "Choose…",
  search: "Search {label}",
  searchPlaceholder: "Search",
  clearSearch: "Clear search",
  close: "Close {label}",
  noMatches: "No matches for “{query}”",
  noResults: "No matches",
  oneResult: "1 option",
  results: "{count} options",
}
```

### Types

```ts
export type SelectSize = "sm" | "md" | "lg" | "xl";

export interface SelectOption {
  /** What the field holds and posts, e.g. "eu-west". */
  value: string;
  /** What people read, e.g. "Europe (Ireland)". Typeahead matches it. */
  label: string;
  /** A muted second line in the list, e.g. "Lowest latency for EU users". */
  description?: string;
  /** A 16 px icon before the label, in the list and in the field; with `opening="morph"`, also a 20 px avatar. */
  icon?: ReactNode;
  /** With `opening="morph"`: a short trailing detail in tabular figures, e.g. "UTC+1" or "12". */
  meta?: string;
  /** With `opening="morph"` and search: more words that find this option, e.g. "germany cet". */
  keywords?: string;
  /** Shown dimmed and skipped. */
  disabled?: boolean;
}

export interface SelectGroup {
  /** A heading that also names the group, e.g. "Americas". */
  label: string;
  /** The group's options. */
  options: SelectOption[];
}

export type SelectLabels = typeof selectLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/select. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/select.tsx`.
