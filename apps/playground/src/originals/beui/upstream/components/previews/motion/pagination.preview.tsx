// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/motion/pagination.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { Pagination } from "../../motion/pagination";

export function PaginationPreview() {
  const [page, setPage] = useState(6);
  return (
    <div className="flex flex-col items-center gap-4">
      <Pagination totalPages={20} page={page} onPageChange={setPage} />
      <p className="text-xs text-muted-foreground tabular-nums">
        Page {page} of 20
      </p>
    </div>
  );
}
