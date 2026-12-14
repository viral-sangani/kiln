# Expanding search

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A round search button that stretches into a field where it stands, with a live result count and a / shortcut.

```tsx
import { ExpandingSearch } from "@kiln/ui/glass";
```

Search words: search, collapsible search, search icon, toolbar search, filter list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ExpandingSearch } from "@kiln/ui/glass";
import { useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const CUSTOMERS = [
  { name: "Juniper Labs", plan: "Scale", mrr: 1200 },
  { name: "Fernhill Design Co.", plan: "Team", mrr: 480 },
  { name: "Copperleaf Bakery", plan: "Starter", mrr: 90 },
  { name: "Harbor & Pine", plan: "Team", mrr: 480 },
  { name: "Bluebell Dental", plan: "Starter", mrr: 90 },
  { name: "Oakridge Freight", plan: "Scale", mrr: 1200 },
];

export default function ExpandingSearchDemo() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = CUSTOMERS.filter((c) => !q || c.name.toLowerCase().includes(q) || c.plan.toLowerCase().includes(q));
  const total = rows.reduce((sum, c) => sum + c.mrr, 0);
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-3 shadow-resting">
      <div className="flex items-center gap-3 pl-1">
        <p className="shrink-0 text-body font-medium text-ink">Customers</p>
        <ExpandingSearch
          side="end"
          width={220}
          value={query}
          onValueChange={setQuery}
          results={rows.length}
          placeholder="Search customers"
          aria-label="Search customers"
          className="flex-1"
        />
      </div>
      <ul className="mt-2 flex flex-col">
        {rows.map((c) => (
          <li key={c.name} className="flex h-8 items-center justify-between gap-3 px-1 text-label">
            <span className="truncate text-ink">{c.name}</span>
            <span className="shrink-0 tabular-nums text-ink-muted">
              {c.plan} · {usd(c.mrr).replace(".00", "")}/mo
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="px-1 py-2 text-label text-ink-muted">No customers match “{query.trim()}”.</li>}
      </ul>
      <p className="mt-1 flex justify-between border-t border-line px-1 pt-2 text-label text-ink-muted">
        <span>{count(rows.length, "customer", "customers")}</span>
        <span className="tabular-nums">{usd(total).replace(".00", "")}/mo</span>
      </p>
    </div>
  );
}
```

## API

### ExpandingSearch

A search that waits as a round icon button and opens into a field where it stands: the circle stretches into a
pill (the glyph stays put when it grows to the right), the text fades in and takes the caret. The close button or Escape clears
the text and folds it back; leaving it empty folds it too.

`ExpandingSearch(props: ExpandingSearchProps)`. Defaults: `defaultValue = ""`, `defaultOpen = false`, `width = 280`, `side = "start"`, `size = "md"`, `variant = "field"`, `placeholder = "Search"`, `shortcut = "/"`, `resultsLabel = plural`, `loading = false`, `disabled = false`, `"aria-label" = "Search"`, `className = ""`.

```ts
export interface ExpandingSearchProps {
  value?: string;
  defaultValue?: string;
  /** Every keystroke. Closing the search clears the text. */
  onValueChange?: (value: string) => void;
  /** Enter in the field, with the trimmed query. */
  onSearch?: (query: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width of the open field in px (280). It never grows past its container. */
  width?: number;
  /** The edge that stays put: start grows to the right, end grows to the left (a toolbar's right end). */
  side?: "start" | "end";
  /** 32 or 36 px tall. */
  size?: ExpandingSearchSize;
  variant?: ExpandingSearchVariant;
  placeholder?: string;
  /** A key that opens it from anywhere on the page, shown as a keycap while the field is empty ("/"). False turns it off. */
  shortcut?: string | false;
  /** How many matches the query has. Shown in the field while there is text, and read out once typing pauses. */
  results?: number;
  /** Words for the count (No results, 1 result, 14 results). */
  resultsLabel?: (count: number) => string;
  /** Swaps the glyph for a spinner while results load. */
  loading?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  /** Names the button and the field (Search). */
  "aria-label"?: string;
  className?: string;
  ref?: Ref<ExpandingSearchHandle>;
}
```

### Types

```ts
export type ExpandingSearchSize = "sm" | "md";

/** field: a soft grey pill with a hairline (for white cards). surface: a white pill (for grey toolbars). ghost: a bare icon until it opens. */
export type ExpandingSearchVariant = "field" | "surface" | "ghost";

export interface ExpandingSearchHandle {
  /** Opens the field and puts the caret in it. */
  focus: () => void;
  /** Opens or folds the field without moving focus (tours, demos). */
  setOpen: (open: boolean) => void;
  /** Replaces the text without moving focus (tours, demos). */
  setText: (text: string) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/expanding-search.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/expanding-search` in the playground.
