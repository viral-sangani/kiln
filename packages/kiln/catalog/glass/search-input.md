# Search input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A search field with a ⌘K shortcut, a spinner, a result count and recent searches, or a round button that opens into one.

```tsx
import { SearchInput } from "@kilnui/react/glass";
```

Search words: search, command K, search bar, recent searches, find, expanding search, collapsible search, toolbar search.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SearchInput } from "@kilnui/react/glass";
import { useEffect, useRef, useState } from "react";

const PARTS = [
  { name: "Shimano 105 chain, 11-speed", stock: 14 },
  { name: "KMC X11 chain, 11-speed", stock: 6 },
  { name: "SRAM PG-1130 cassette, 11–36", stock: 3 },
  { name: "Shimano Deore rear derailleur", stock: 2 },
  { name: "Brake pads, resin, Shimano B05S", stock: 22 },
  { name: "Brake cable, stainless, 2000 mm", stock: 40 },
  { name: "Inner tube 700×28c, Presta", stock: 31 },
  { name: "Inner tube 29×2.4, Schrader", stock: 9 },
  { name: "Continental GP5000 tyre, 700×28c", stock: 4 },
  { name: "Bar tape, cork, black", stock: 12 },
];

export default function SearchInputDemo() {
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Every word has to appear in the part's name.
  const words = searched === null ? [] : searched.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = PARTS.filter((part) => words.every((word) => part.name.toLowerCase().includes(word)));

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <SearchInput
        aria-label="Search parts"
        placeholder="Search parts in stock"
        defaultRecent={["chain 11-speed", "brake pads", "inner tube 700"]}
        loading={loading}
        results={searched === null || loading ? undefined : hits.length}
        onSearch={(query) => {
          setLoading(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setLoading(false);
            setSearched(query);
          }, 500);
        }}
      />
      {searched === null ? (
        <p className="text-label text-ink-muted">Press Enter to search, or pick a recent search.</p>
      ) : (
        <ul aria-label={`Parts matching “${searched}”`} className="flex flex-col">
          {hits.slice(0, 4).map((part) => (
            <li key={part.name} className="flex items-baseline justify-between gap-3 border-b border-line-soft py-2 text-body text-ink last:border-0">
              <span className="min-w-0 truncate">{part.name}</span>
              <span className={`shrink-0 text-label tabular-nums ${part.stock < 5 ? "text-caution-ink" : "text-ink-muted"}`}>{part.stock} in stock</span>
            </li>
          ))}
          {hits.length === 0 && <li className="py-2 text-label text-ink-muted">Nothing in stock matches. Try fewer words.</li>}
        </ul>
      )}
    </div>
  );
}
```

## API

### SearchInput

A search field with a ⌘K shortcut, a spinner while results load, an optional result count and a list of recent
searches. With `collapsible` it waits as a round button and opens into the field where it stands.

`SearchInput(props: SearchInputProps)`. Defaults: `defaultValue = ""`, `defaultRecent = []`, `maxRecent = 5`, `loading = false`, `shortcut = "k"`, `size = "md"`, `variant = "outline"`, `collapsible = false`, `defaultOpen = false`, `width = 280`, `side = "start"`, `locale = "en-US"`, `disabled = false`, `className = ""`.

```ts
export interface SearchInputProps extends Omit<ComponentProps<"input">, "size" | "value" | "defaultValue" | "type" | "prefix"> {
  /** The query, when you control it. Without it the field is the browser's own, as a plain input is. */
  value?: string;
  /** The query it starts with, e.g. a saved filter. */
  defaultValue?: string;
  /** Every keystroke, a clear and a picked recent search, e.g. `setQuery`. */
  onValueChange?: (value: string) => void;
  /** Enter, or a pick from Recent, with the trimmed query. The query is added to the top of Recent. */
  onSearch?: (query: string) => void;
  /** Past searches, newest first, when you keep them, e.g. from local storage. */
  recent?: string[];
  /** Past searches it starts with, e.g. `["chain wear", "tubeless"]`. Without any, there is no Recent list. */
  defaultRecent?: string[];
  /** Called with the new list when a search is added or removed. */
  onRecentChange?: (recent: string[]) => void;
  /** How many searches Recent keeps (5). */
  maxRecent?: number;
  /** Swaps the search glyph for a spinner while results load. */
  loading?: boolean;
  /** How many matches the query has: shown in the field while there is text, and read out once typing pauses. */
  results?: number;
  /** The letter that focuses the field with ⌘ or Ctrl (k). False turns the shortcut and its keycap off. */
  shortcut?: string | false;
  /** 32, 36 or 40 px tall, as Input. */
  size?: SearchInputSize;
  /** The field's surface. Ghost suits a toolbar with `collapsible`. */
  variant?: SearchInputVariant;
  /** Waits as a round button and opens into the field where it stands; closing clears the text and folds it. */
  collapsible?: boolean;
  /** With `collapsible`: whether it is open, when you control it. */
  open?: boolean;
  /** With `collapsible`: open at first. */
  defaultOpen?: boolean;
  /** With `collapsible`: called when it opens or folds. */
  onOpenChange?: (open: boolean) => void;
  /** With `collapsible`: the open field's width in px (280). It never grows past its container. */
  width?: number;
  /** With `collapsible`: the edge that stays put. start grows toward the end; end grows toward the start (a toolbar's end). */
  side?: "start" | "end";
  /** Formats the result count, e.g. "de-DE" for 1.240. Default "en-US". */
  locale?: string;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<SearchInputLabels>;
  /** Class for the wrapper that holds the field and the Recent list. */
  className?: string;
}
```

### Also exported

```ts
const searchInputLabels: SearchInputLabels = {
  search: "Search",
  placeholder: "Search",
  clear: "Clear search",
  close: "Close search",
  recent: "Recent",
  removed: "Removed {name} from recent searches",
  removeTitle: "Remove {name}",
  instructions: "Use the arrow keys to move, Enter to search, and Delete to remove a search.",
  escapeHint: "Escape closes the search.",
  results: (count, format) => (count === 0 ? "No results" : `${format(count)} ${count === 1 ? "result" : "results"}`),
  keyControl: "Ctrl",
}
```

### Types

```ts
export type SearchInputSize = "sm" | "md" | "lg";

/** outline: a white field with a hairline. filled: a grey well (on white cards). ghost: a bare glyph until it opens. */
export type SearchInputVariant = "outline" | "filled" | "ghost";

/** Every word the search shows or says. `{name}` is filled in. */
export interface SearchInputLabels {
  /** "Search": names the field when there is no `aria-label`. */
  search: string;
  /** "Search": the field's placeholder. */
  placeholder: string;
  /** "Clear search" */
  clear: string;
  /** "Close search" */
  close: string;
  /** "Recent": the recent searches' heading. */
  recent: string;
  /** "Removed {name} from recent searches": announced. */
  removed: string;
  /** "Remove {name}": a recent search's remove button. */
  removeTitle: string;
  /** "Use the arrow keys to move, Enter to search, and Delete to remove a search." */
  instructions: string;
  /** "Escape closes the search." */
  escapeHint: string;
  /** "No results", "1 result", "12 results": the result count, in the field and read out once typing pauses. */
  results: (count: number, format: (n: number) => string) => string;
  /** "Ctrl": the shortcut's key cap away from Apple devices. */
  keyControl: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/search-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/search-input.tsx`.
