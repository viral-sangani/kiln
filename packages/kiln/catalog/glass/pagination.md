# Pagination

Liquid Glass theme · Navigation · component · ported from UI Stacks (MIT)

Steps through a long list a page at a time, with a rows-per-page picker and the visible range.

```tsx
import { Pagination } from "@kilnui/react/glass";
```

Search words: pagination, pager, page numbers, rows per page, table footer, next and previous.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Pagination } from "@kilnui/react/glass";
import { useState } from "react";

/* Pagination: search results in a photo archive, with the compact pager beside the heading and the full one under
   the list, kept on the same page. */
const TOTAL = 1284;
const PLACES = ["Harbour", "Mill Street", "North Pier", "Market Hall", "Lighthouse", "Rope Walk", "Cathedral Close", "Station Yard"];
const PHOTOGRAPHERS = ["E. Marsh", "A. Lindqvist", "J. Okoro", "M. Ferreira"];

/** The plates on one page of results, worked out from the page so every page reads differently. */
function platesOn(page: number, size: number) {
  const first = (page - 1) * size;
  return Array.from({ length: Math.min(size, TOTAL - first) }, (_, i) => {
    const n = first + i;
    return {
      plate: `${1898 + ((n * 11) % 54)}-${String(17 + ((n * 7) % 900)).padStart(3, "0")}`,
      title: `${PLACES[n % PLACES.length]}, ${["morning", "low tide", "after rain", "in snow", "at dusk"][n % 5]}`,
      by: PHOTOGRAPHERS[n % PHOTOGRAPHERS.length],
    };
  });
}

export default function PaginationDemo() {
  const [page, setPage] = useState(3);
  const [pageSize, setPageSize] = useState(5);
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-body font-medium text-ink">Results for “harbour”</h3>
        <Pagination variant="compact" total={TOTAL} page={page} onPageChange={setPage} pageSize={pageSize} aria-label="Result pages, top" />
      </div>
      <ul className="divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {platesOn(page, pageSize).map((item) => (
          <li key={item.plate} className="flex items-baseline gap-3 px-4 py-2.5">
            <span className="w-20 shrink-0 text-label tabular-nums text-ink-muted">{item.plate}</span>
            <span className="min-w-0 flex-1 truncate text-body text-ink">{item.title}</span>
            <span className="hidden shrink-0 text-label text-ink-muted sm:inline">{item.by}</span>
          </li>
        ))}
      </ul>
      <Pagination
        total={TOTAL}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizes={[5, 10, 25]}
        itemLabel="photographs"
        aria-label="Result pages"
      />
    </div>
  );
}
```

## API

### Pagination

`Pagination(props: PaginationProps)`. Defaults: `defaultPage = 1`, `pageSizes = [10, 20, 50, 100]`, `siblings = 1`, `variant = "default"`, `showRange = true`, `locale = "en-US"`, `disabled = false`, `"aria-label" = "Pagination"`, `className = ""`.

```ts
export interface PaginationProps extends Omit<ComponentProps<"nav">, "children" | "aria-label" | "ref"> {
  /** Number of items across all pages, e.g. 312. */
  total: number;
  /** 1-based current page. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** Choices for “Rows per page”. Pass an empty array to hide the select. */
  pageSizes?: number[];
  /** Pages shown on each side of the current one before an ellipsis. 1 keeps the pager at about 300 px; in a narrower container only the ends and the current page show. */
  siblings?: number;
  /** Default: rows per page, the range and numbered pages. Compact: ‹ Page 2 of 16 ›. */
  variant?: PaginationVariant;
  /** Show “21–40 of 312”. */
  showRange?: boolean;
  /** Noun after the total, e.g. "invoices" → “21–40 of 312 invoices”. */
  itemLabel?: string;
  /** BCP 47 locale for every number shown or spoken, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  disabled?: boolean;
  /** Accessible name of the nav landmark. */
  "aria-label"?: string;
  /** The words it writes itself, e.g. { rowsPerPage: "Lignes par page" }. Numbers come in already formatted. */
  labels?: Partial<PaginationLabels>;
  /** The root: the nav in the compact variant, else the wrapper around the size select, range and nav. Other native props go there too. */
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export type PaginationVariant = "default" | "compact";

/** The words Pagination writes itself. */
export interface PaginationLabels {
  /** Beside and names the page size select. */
  rowsPerPage: string;
  /** Names the arrow back. */
  previous: string;
  /** Names the arrow forward. */
  next: string;
  /** Names a page button, e.g. (n) => `Page ${n}`. */
  page: (n: string) => string;
  /** Names an ellipsis that jumps over hidden pages, e.g. (n) => `Jump to page ${n}`. */
  jumpTo: (n: string) => string;
  /** The word before the page number in the compact pager, e.g. "Page". */
  pageWord: string;
  /** The word between a range or page and the total, e.g. "of". */
  of: string;
  /** Read out after a move, e.g. (page, count) => `Page ${page} of ${count}`. */
  pageOf: (page: string, count: string) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/pagination. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/pagination.tsx`.
