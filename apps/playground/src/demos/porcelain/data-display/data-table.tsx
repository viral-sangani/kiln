"use client";

import { Badge } from "@kiln/ui/porcelain";
import { useState } from "react";
import {
  DataTable,
  Pagination,
  sortDataTableRows,
  type DataTableColumn,
  type DataTableSort,
} from "@kiln/ui/porcelain";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ─── Data table ─────────────────────────────────────────────────────────────────────────────────
interface Invoice {
  id: string;
  customer: string;
  status: "paid" | "due" | "overdue" | "draft";
  /** ISO date */
  issued: string;
  amount: number;
}

const INVOICES: Invoice[] = [
  { id: "INV-2041", customer: "Brightwell Studio", status: "paid", issued: "2026-11-03", amount: 4200 },
  { id: "INV-2042", customer: "Okafor & Lindqvist", status: "paid", issued: "2026-11-05", amount: 12850 },
  { id: "INV-2043", customer: "Harbour Row Bakery", status: "overdue", issued: "2026-11-08", amount: 640 },
  { id: "INV-2044", customer: "Quillbase", status: "paid", issued: "2026-11-12", amount: 9300 },
  { id: "INV-2045", customer: "Ferncrest Supply", status: "due", issued: "2026-11-15", amount: 2275 },
  { id: "INV-2046", customer: "Tidewater Clinic", status: "overdue", issued: "2026-11-18", amount: 5120 },
  { id: "INV-2047", customer: "Northfield Cycles", status: "due", issued: "2026-11-22", amount: 1480 },
  { id: "INV-2048", customer: "Brightwell Studio", status: "due", issued: "2026-11-26", amount: 3900 },
  { id: "INV-2049", customer: "Marlow Analytics", status: "draft", issued: "2026-12-01", amount: 18600 },
  { id: "INV-2050", customer: "Quillbase", status: "due", issued: "2026-12-03", amount: 7450 },
  { id: "INV-2051", customer: "Alder & Finch", status: "draft", issued: "2026-12-06", amount: 860 },
  { id: "INV-2052", customer: "Ferncrest Supply", status: "due", issued: "2026-12-08", amount: 3310 },
];

const INVOICE_STATUS = {
  paid: { label: "Paid", tone: "success" },
  due: { label: "Due", tone: "neutral" },
  overdue: { label: "Overdue", tone: "danger" },
  draft: { label: "Draft", tone: "neutral" },
} as const;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const INVOICE_COLUMNS: DataTableColumn<Invoice>[] = [
  { key: "id", header: "Invoice", sortable: true, width: 120 },
  { key: "customer", header: "Customer", sortable: true },
  {
    key: "status",
    header: "Status",
    width: 120,
    hideBelow: 520,
    text: (row) => INVOICE_STATUS[row.status].label,
    cell: (row) => (
      <Badge tone={INVOICE_STATUS[row.status].tone} size="sm" dot>
        {INVOICE_STATUS[row.status].label}
      </Badge>
    ),
  },
  { key: "issued", header: "Issued", sortable: true, width: 136, hideBelow: 640, cell: (row) => shortDate.format(new Date(`${row.issued}T12:00`)) },
  { key: "amount", header: "Amount", sortable: true, numeric: true, width: 112, cell: (row) => usd0.format(row.amount) },
];

export default function DataTableDemo() {
  const pageSize = 5;
  const [sort, setSort] = useState<DataTableSort | null>({ key: "issued", direction: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  // Sort every invoice, then show one page; `manualSort` tells the table the rows arrive in order.
  const rows = sortDataTableRows(INVOICES, INVOICE_COLUMNS, sort).slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex w-full flex-col gap-3">
      <DataTable
        label="Invoices"
        rows={rows}
        columns={INVOICE_COLUMNS}
        manualSort
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowActivate={(row) => setOpened(row.id)}
        minWidth={440}
        footer={<Pagination total={INVOICES.length} page={page} onPageChange={setPage} pageSize={pageSize} variant="compact" itemLabel="invoices" />}
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length} selected · {opened ? `Opened ${opened}` : "Click a row to open it"}
      </p>
    </div>
  );
}
