"use client";

import { useState } from "react";
import {
  Badge,
  DataTable,
  Pagination,
  SegmentedControl,
  sortDataTableRows,
  type DataTableColumn,
  type DataTableSort,
} from "@kilnui/react/porcelain";

// ─── Data table: the seed library's loans ───────────────────────────────────────────────────────
interface Loan {
  id: string;
  variety: string;
  borrower: string;
  status: "out" | "returned" | "overdue" | "reserved";
  /** ISO date the seed is due back, after the harvest. */
  due: string;
  packets: number;
}

const LOANS: Loan[] = [
  { id: "L-0418", variety: "Cherokee Purple tomato", borrower: "Wren Adeyemi", status: "out", due: "2026-10-15", packets: 2 },
  { id: "L-0419", variety: "Painted Mountain corn", borrower: "Bastien Morel", status: "returned", due: "2026-10-01", packets: 1 },
  { id: "L-0421", variety: "Ojo de Cabra bean", borrower: "Kalani Akana", status: "overdue", due: "2026-09-20", packets: 3 },
  { id: "L-0422", variety: "Lemon cucumber", borrower: "Ffion Pritchard", status: "out", due: "2026-10-15", packets: 1 },
  { id: "L-0425", variety: "Gete-okosomin squash", borrower: "Dalia Esperanza Villalobos-Ríos", status: "reserved", due: "2026-11-01", packets: 1 },
  { id: "L-0427", variety: "Red Russian kale", borrower: "Tamsin Okoro", status: "returned", due: "2026-08-30", packets: 2 },
  { id: "L-0430", variety: "Moon and Stars watermelon", borrower: "Yusuf Demir", status: "out", due: "2026-10-30", packets: 1 },
  { id: "L-0431", variety: "Tongues of Fire bean", borrower: "Wren Adeyemi", status: "overdue", due: "2026-09-12", packets: 2 },
  { id: "L-0433", variety: "Mammoth Grey Stripe sunflower", borrower: "Ingrid Solberg", status: "out", due: "2026-10-20", packets: 4 },
  { id: "L-0436", variety: "Amish Paste tomato", borrower: "Pedro Alcântara", status: "reserved", due: "2026-11-01", packets: 1 },
  { id: "L-0438", variety: "Dragon Tongue bean", borrower: "Mirela Popescu", status: "out", due: "2026-10-15", packets: 2 },
];

const LOAN_STATUS = {
  out: { label: "Out", tone: "neutral" },
  returned: { label: "Returned", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
  reserved: { label: "Reserved", tone: "neutral" },
} as const;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const LOAN_COLUMNS: DataTableColumn<Loan>[] = [
  { key: "variety", header: "Variety", sortable: true },
  { key: "borrower", header: "Borrower", sortable: true, hideBelow: 480 },
  {
    key: "status",
    header: "Status",
    width: 120,
    text: (row) => LOAN_STATUS[row.status].label,
    cell: (row) => (
      <Badge tone={LOAN_STATUS[row.status].tone} size="sm" dot>
        {LOAN_STATUS[row.status].label}
      </Badge>
    ),
  },
  { key: "due", header: "Due back", sortable: true, width: 112, hideBelow: 640, cell: (row) => shortDate.format(new Date(`${row.due}T12:00`)) },
  { key: "packets", header: "Packets", sortable: true, numeric: true, width: 96, hideBelow: 400 },
];

const STATES = [
  { value: "loans", label: "Loans" },
  { value: "loading", label: "Loading" },
  { value: "none", label: "None" },
  { value: "error", label: "Error" },
];

export default function DataTableDemo() {
  const pageSize = 5;
  const [state, setState] = useState("loans");
  const [sort, setSort] = useState<DataTableSort | null>({ key: "due", direction: "asc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState<Loan | null>(null);
  const loans = state === "loans" ? LOANS : [];
  // Sort every loan, then show one page; `manualSort` tells the table the rows arrive in order.
  const rows = sortDataTableRows(loans, LOAN_COLUMNS, sort).slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl aria-label="Table state" size="sm" options={STATES} value={state} onValueChange={setState} className="self-start" />
      <DataTable
        label="Seed loans"
        rows={rows}
        columns={LOAN_COLUMNS}
        manualSort
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowActivate={setOpened}
        loading={state === "loading"}
        error={state === "error" ? "The loan ledger didn’t load. Check the connection and try again." : undefined}
        minWidth={260}
        footer={
          loans.length > pageSize ? <Pagination total={loans.length} page={page} onPageChange={setPage} pageSize={pageSize} variant="compact" itemLabel="loans" /> : undefined
        }
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length} selected · {opened ? `${opened.variety}, lent to ${opened.borrower}` : "Open a loan to see who has it"}
      </p>
    </div>
  );
}
