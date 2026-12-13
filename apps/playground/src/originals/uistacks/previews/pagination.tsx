/* The same scene as Kiln's pagination demo, built from the UI Stacks original. */
import { Pagination } from "../components/navigation/pagination";
import { useState } from "react";

/* Pagination: an invoice list with the compact pager in its header and the full pager in its footer, kept in step. */
export default function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(20);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <p className="text-[14px] font-medium text-fg">Invoices</p>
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
