# Pagination

Liquid Glass theme · Navigation · component · ported from UI Stacks (MIT)

Steps through a long list a page at a time, with a rows-per-page picker and the visible range.

```tsx
import { Pagination } from "@kiln/ui/glass";
```

Search words: pagination, pager, page numbers, rows per page, table footer, next and previous.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Pagination } from "@kiln/ui/glass";
import { useState } from "react";

/* Pagination: an invoice list with the compact pager in its header and the full pager in its footer, kept in step. */
export default function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(20);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <p className="text-body font-medium text-ink">Invoices</p>
        <Pagination variant="compact" total={312} page={page} onPageChange={setPage} pageSize={pageSize} aria-label="Invoice pages, header" />
      </div>
      <Pagination
        total={312}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizes={[10, 20, 50]}
        itemLabel="invoices"
        aria-label="Invoice pages"
      />
    </div>
  );
}
```

## API

### Pagination

`Pagination(props: PaginationProps)`. Defaults: `defaultPage = 1`, `pageSizes = [10, 20, 50, 100]`, `siblings = 1`, `variant = "default"`, `showRange = true`, `locale = "en-US"`, `disabled = false`, `"aria-label" = "Pagination"`, `className = ""`.

```ts
export interface PaginationProps {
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
  className?: string;
}
```

### Types

```ts
export type PaginationVariant = "default" | "compact";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/pagination.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/pagination` in the playground.
