# Morphing search

Liquid Glass theme · Text entry · component · ported from beUI (MIT)

A search bar that widens when focused and grows a panel of results, or turns search terms into filter chips.

```tsx
import { MorphingSearch } from "@kilnui/react/glass";
```

Search words: search bar, autocomplete, combobox, filter chips, quick switcher, recent searches, typeahead.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { MorphingSearch, type MorphingSearchResult } from "@kilnui/react/glass";
import { Calendar, LayoutDashboard, Package, Users, Wrench } from "lucide-react";

/* Morphing search: one bar, two modes. With `results` it is a quick switcher; without, Enter turns terms into filter chips. */
const PAGES: MorphingSearchResult[] = [
  { id: "workshop", title: "Workshop", description: "Bikes on the stands today", icon: <LayoutDashboard />, keywords: ["home", "overview", "today"] },
  { id: "repairs", title: "Repairs", description: "Booked, in progress and ready", icon: <Wrench />, keywords: ["tickets", "jobs", "work orders"] },
  { id: "bookings", title: "Bookings", description: "Drop-offs and pickups", icon: <Calendar />, keywords: ["schedule", "calendar"] },
  { id: "customers", title: "Customers", description: "Riders and their bikes", icon: <Users />, keywords: ["people", "contacts"] },
  { id: "parts", title: "Parts", description: "Stock and supplier orders", icon: <Package />, keywords: ["inventory", "stock"] },
];

const REPAIR_TERMS = ["Ready to collect", "Waiting for parts", "In progress", "E-bike", "Wheel build", "Over €100", "Returning customer"];

export default function MorphingSearchDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>(["Ready to collect"]);
  return (
    <div className="grid w-full grid-cols-1 gap-10 md:grid-cols-2">
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Pick a result</p>
        <MorphingSearch results={PAGES} onSelect={(page) => setOpened(page.title)} placeholder="Jump to…" label="Jump to a page" />
        <p className="h-5 text-label text-ink-muted" aria-live="polite">
          {opened ? `Opened ${opened}` : ""}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Filter with chips</p>
        <MorphingSearch suggestions={REPAIR_TERMS} chips={filters} onChipsChange={setFilters} defaultRecents={["Waiting for parts"]} placeholder="Filter repairs" maxChips={4} name="filter" />
        <p className="h-5 text-label text-ink-muted">{filters.length ? `${filters.length} of 4 filters` : "No filters"}</p>
      </div>
    </div>
  );
}
```

## API

### MorphingSearch

A search bar that hugs its placeholder at rest, stretches when focused, and grows a panel of results out of its
edge. Pick a result, or build filter chips from suggestions and recent searches.

`MorphingSearch(props: MorphingSearchProps)`. Defaults: `suggestions = []`, `defaultChips = []`, `defaultRecents = []`, `maxRecents = 5`, `defaultQuery = ""`, `defaultOpen = false`, `loading = false`, `side = "bottom"`, `disabled = false`, `className = ""`.

```ts
export interface MorphingSearchProps extends NativeDiv {
  /** Results to pick from, like a quick switcher: picking one calls `onSelect`. Leave out to build filter chips from `suggestions`. */
  results?: MorphingSearchResult[];
  /** Called with the picked result, after its own `onSelect`. */
  onSelect?: (result: MorphingSearchResult) => void;
  /** Terms offered while typing in filter mode; Enter turns the highlighted one (or the typed text) into a chip. */
  suggestions?: string[];
  /** The filter chips in the bar, when you control them. */
  chips?: string[];
  /** The chips at first when uncontrolled. Default none. */
  defaultChips?: string[];
  /** Called with the whole list when a chip is added or removed. */
  onChipsChange?: (chips: string[]) => void;
  /** The most chips allowed at once, e.g. 5. */
  maxChips?: number;
  /** Recent searches, newest first, shown while the field is empty in filter mode. */
  recents?: string[];
  /** The recent searches at first when uncontrolled. */
  defaultRecents?: string[];
  /** Called with the whole list when a recent search is added or removed. */
  onRecentsChange?: (recents: string[]) => void;
  /** Keeps uncontrolled recents in localStorage under this key, e.g. "orders-search". */
  storageKey?: string;
  /** How many recent searches to keep. Default 5. */
  maxRecents?: number;
  /** The text in the field, when you control it. */
  query?: string;
  /** The text at first when uncontrolled. */
  defaultQuery?: string;
  /** Called with the text as it changes, e.g. to fetch suggestions. */
  onQueryChange?: (query: string) => void;
  /** Whether the panel shows, when you control it. */
  open?: boolean;
  /** Whether the panel shows at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the panel opens and false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /** Shows a spinner row while results or suggestions load. */
  loading?: boolean;
  /** Shown when nothing matches in results mode. Default "No results". */
  emptyMessage?: ReactNode;
  /** Which way the panel grows: below the bar, above it, or above unless there is no room. Default "bottom". */
  side?: "top" | "bottom" | "auto";
  /** A single key that focuses the field from anywhere outside a text field, e.g. "/". Shown as a key cap at rest. */
  shortcut?: string;
  /** Hint text in the empty field. Default "Search". */
  placeholder?: string;
  /** Names the field. Default: the placeholder. */
  label?: string;
  /** Greys the bar out and ignores input. */
  disabled?: boolean;
  /** Posts each chip with a form under this name, e.g. "tag". */
  name?: string;
  /** Controls at the end of the bar, e.g. a filter button. */
  actions?: ReactNode;
  /** The id of the form the chips post with, when the search sits outside it. */
  form?: string;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<MorphingSearchLabels>;
}
```

### Also exported

```ts
const morphingSearchLabels: MorphingSearchLabels // 16 keys
```

### Types

```ts
export interface MorphingSearchResult {
  /** Unique key, e.g. "settings-billing". */
  id: string;
  /** The row's main text, matched by the search, e.g. "Billing". */
  title: string;
  /** Smaller text under the title, also matched, e.g. "Invoices and payment methods". */
  description?: string;
  /** Extra words that match but are not shown, e.g. ["card", "plan"]. */
  keywords?: string[];
  /** A 16 px glyph before the title, e.g. `<CreditCard />`. */
  icon?: ReactNode;
  /** Runs when this result is picked, before the search's `onSelect`. */
  onSelect?: () => void;
}

/** Every word the search shows or says. `{value}` and `{max}` are filled in. */
export interface MorphingSearchLabels {
  /** "Search": the field's placeholder. */
  placeholder: string;
  /** "No results": shown when picking finds nothing. */
  empty: string;
  /** "Results": the results list and its heading. */
  results: string;
  /** "Suggestions": the suggestions list and its heading. */
  suggestions: string;
  /** "Recent": the recent searches' heading. */
  recent: string;
  /** "Clear": clears the recent searches. */
  clear: string;
  /** "Cleared recent searches": announced. */
  cleared: string;
  /** "Arrow keys move through the results; Enter opens one.": the field's description when picking results. */
  hintResults: string;
  /** "Enter adds a filter. Backspace at the start of the field selects the last filter, and again removes it. Delete removes the highlighted recent search." */
  hintFilters: string;
  /** "Up to {max} filters": shown when no more filters fit. */
  full: string;
  /** "Added filter {value}": announced. */
  added: string;
  /** "Removed filter {value}": announced. */
  removed: string;
  /** "Remove filter {value}": a chip's remove button. */
  removeChip: string;
  /** "Removed {value} from recent searches": announced. */
  removedRecent: string;
  /** "Recent searches": the list of recent searches. */
  recentSearches: string;
  /** "Searching…": shown while results load. */
  searching: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/morphing-search. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/morphing-search.tsx`.
