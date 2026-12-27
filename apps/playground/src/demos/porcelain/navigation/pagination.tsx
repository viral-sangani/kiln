"use client";

import { Pagination } from "@kilnui/react/porcelain";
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
