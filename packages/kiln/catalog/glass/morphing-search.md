# Morphing search

Liquid Glass theme · Text entry · component · ported from beUI (MIT)

A search bar that widens when focused and grows a panel of results, or turns search terms into filter chips.

```tsx
import { MorphingSearch } from "@kiln/ui/glass";
```

Search words: search bar, autocomplete, combobox, filter chips, quick switcher, recent searches, typeahead.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { MorphingSearch, type MorphingSearchResult } from "@kiln/ui/glass";
import { Calendar, LayoutDashboard, Receipt, Settings, Users } from "lucide-react";

/* Morphing search: one bar, two modes. With `results` it is a quick switcher; without, Enter turns terms into filter chips. */
const PAGES: MorphingSearchResult[] = [
  { id: "dashboard", title: "Dashboard", description: "Today's numbers at a glance", icon: <LayoutDashboard />, keywords: ["home", "overview"] },
  { id: "invoices", title: "Invoices", description: "Sent, paid and overdue", icon: <Receipt />, keywords: ["billing", "payments"] },
  { id: "calendar", title: "Calendar", description: "Meetings and deadlines", icon: <Calendar />, keywords: ["schedule", "events"] },
  { id: "people", title: "People", description: "Your team and guests", icon: <Users />, keywords: ["members", "contacts"] },
  { id: "settings", title: "Settings", description: "Workspace and account", icon: <Settings />, keywords: ["preferences", "account"] },
];

const ORDER_TERMS = ["Paid", "Refunded", "Pending", "Express shipping", "Gift wrap", "Over $100", "Returning customer"];

export default function MorphingSearchDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>(["Paid"]);
  return (
    <div className="grid w-full gap-10 md:grid-cols-2">
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Pick a result</p>
        <MorphingSearch results={PAGES} onSelect={(page) => setOpened(page.title)} placeholder="Jump to…" label="Jump to a page" />
        <p className="h-5 text-label text-ink-muted" aria-live="polite">
          {opened ? `Opened ${opened}` : ""}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Filter with chips</p>
        <MorphingSearch suggestions={ORDER_TERMS} chips={filters} onChipsChange={setFilters} defaultRecents={["Pending"]} placeholder="Filter orders" maxChips={4} name="filter" />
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

`MorphingSearch(props: MorphingSearchProps)`. Defaults: `suggestions = []`, `defaultChips = []`, `defaultRecents = []`, `maxRecents = 5`, `defaultQuery = ""`, `defaultOpen = false`, `loading = false`, `emptyMessage = "No results"`, `side = "bottom"`, `placeholder = "Search"`, `disabled = false`, `className = ""`.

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
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/morphing-search.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/morphing-search` in the playground.
