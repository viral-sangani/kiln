# Search input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A search field with a ⌘K shortcut, a loading spinner and a list of recent searches.

```tsx
import { SearchInput } from "@kiln/ui/glass";
```

Search words: search, command K, search bar, recent searches, find.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SearchInput } from "@kiln/ui/glass";
import { useEffect, useRef, useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const ARTICLES = [
  "Refund a card payment",
  "Refunds on annual plans",
  "Export invoices to CSV",
  "Change your billing email",
  "Add a teammate to your workspace",
  "Turn on two-step verification",
  "Download a past receipt",
  "Cancel or pause a subscription",
];

export default function SearchInputDemo() {
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Every word has to appear in the title; a trailing "s" is dropped so "invoices" finds "invoice".
  const words = searched === null ? [] : searched.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = ARTICLES.filter((a) => words.every((w) => a.toLowerCase().includes(w.replace(/s$/, ""))));

  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <SearchInput
        aria-label="Search help articles"
        placeholder="Search help articles"
        defaultRecent={["refund", "export invoices", "billing email"]}
        loading={loading}
        onSearch={(q) => {
          setLoading(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setLoading(false);
            setSearched(q);
          }, 600);
        }}
      />
      <p role="status" className="text-label text-ink-muted">
        {searched === null ? "Press Enter to search, or pick a recent search." : `${count(hits.length, "article", "articles")} for “${searched}”`}
      </p>
      {hits.length > 0 && searched !== null && (
        <ul className="flex flex-col gap-1">
          {hits.slice(0, 3).map((a) => (
            <li key={a} className="text-body text-ink">
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

## API

### SearchInput

`SearchInput(props: SearchInputProps)`. Defaults: `defaultValue = ""`, `defaultRecent = []`, `maxRecent = 5`, `loading = false`, `shortcut = "k"`, `placeholder = "Search"`, `size = "md"`, `disabled = false`, `recentLabel = "Recent"`, `"aria-label" = "Search"`, `className = ""`.

```ts
export interface SearchInputProps {
  value?: string;
  defaultValue?: string;
  /** Every keystroke. */
  onValueChange?: (value: string) => void;
  /** Enter, or a pick from Recent. The query is added to the top of Recent. */
  onSearch?: (query: string) => void;
  /** Past searches, newest first. */
  recent?: string[];
  defaultRecent?: string[];
  onRecentChange?: (recent: string[]) => void;
  /** How many searches Recent keeps (5). */
  maxRecent?: number;
  /** Swaps the search glyph for a spinner while results load. */
  loading?: boolean;
  /** The letter that focuses the field with ⌘ or Ctrl (k). False turns the shortcut and its keycap off. */
  shortcut?: string | false;
  placeholder?: string;
  size?: SearchInputSize;
  disabled?: boolean;
  /** The list's heading. */
  recentLabel?: string;
  /** Imperative focus / setOpen / setActive. */
  ref?: Ref<SearchInputHandle>;
  name?: string;
  id?: string;
  /** Names the field (Search). */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type SearchInputSize = "sm" | "md" | "lg";

export interface SearchInputHandle {
  focus: () => void;
  /** Opens or closes the Recent list without moving focus (for a scripted tour). */
  setOpen: (open: boolean) => void;
  /** Highlights a Recent row by index (-1 for none), as the arrow keys do. */
  setActive: (index: number) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/search-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/search-input` in the playground.
