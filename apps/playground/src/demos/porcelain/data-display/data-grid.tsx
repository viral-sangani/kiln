"use client";

import { Badge, DataGrid, type DataGridColumn, type DataGridInsertPosition } from "@kiln/ui/porcelain";
import { useRef, useState } from "react";

interface Account {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: "Free" | "Team" | "Business";
  seats: number;
  [extra: string]: string | number;
}

const FIRST = ["Ada", "Bram", "Cleo", "Dev", "Esme", "Femi", "Gus", "Hana", "Ivo", "Juno", "Kai", "Lena", "Milo", "Nia", "Oren", "Pia"];

const LAST = ["Brennan", "Castillo", "Dahl", "Eze", "Fontaine", "Grieg", "Hale", "Iqbal", "Jansen", "Kowal", "Lund", "Moreau"];

const COMPANIES = ["Northwind", "Bluebird Labs", "Cobalt & Co", "Driftwood", "Elm Street Studio", "Fernhill", "Granite Works", "Harbor Mill"];

const PLANS: Account["plan"][] = ["Free", "Team", "Business"];

const PAGE = 40;

const MAX_ROWS = 400;

/** A small seeded generator, so every load makes the same rows. */
function makeAccounts(from: number, count: number): Account[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k;
    const seed = (i * 9301 + 49297) % 233280;
    const first = FIRST[seed % FIRST.length]!;
    const last = LAST[(seed >> 3) % LAST.length]!;
    return {
      id: `acc-${i + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      company: COMPANIES[(seed >> 5) % COMPANIES.length]!,
      plan: PLANS[seed % 3]!,
      seats: 1 + (seed % 48),
    };
  });
}

const GRID_COLUMNS: DataGridColumn<Account>[] = [
  { key: "name", header: "Name", editable: true, sortable: true, width: 170 },
  { key: "email", header: "Email", editable: true, sortable: true, width: 210 },
  { key: "company", header: "Company", editable: true, sortable: true, width: 150 },
  { key: "plan", header: "Plan", sortable: true, width: 110, cell: (row) => <Badge size="sm" tone={row.plan === "Business" ? "accent" : row.plan === "Team" ? "success" : "neutral"}>{row.plan}</Badge> },
  { key: "seats", header: "Seats", sortable: true, align: "end", width: 120 },
];

export default function DataGridDemo() {
  const [rows, setRows] = useState(() => makeAccounts(0, 60));
  const [columns, setColumns] = useState(GRID_COLUMNS);
  const [loading, setLoading] = useState(false);
  const next = useRef(60);
  const added = useRef(0);
  const loadMore = () => {
    if (next.current >= MAX_ROWS) return;
    setLoading(true);
    setTimeout(() => {
      setRows((list) => [...list, ...makeAccounts(next.current, PAGE)]);
      next.current += PAGE;
      setLoading(false);
    }, 700);
  };
  const insertRow = (key: string, position: DataGridInsertPosition) =>
    setRows((list) => {
      const at = list.findIndex((row) => row.id === key) + (position === "after" ? 1 : 0);
      const fresh: Account = { id: `new-${++added.current}`, name: "", email: "", company: "", plan: "Free", seats: 1 };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  const insertColumn = (key: string, position: DataGridInsertPosition) =>
    setColumns((list) => {
      const at = list.findIndex((column) => column.key === key) + (position === "after" ? 1 : 0);
      const fresh: DataGridColumn<Account> = { key: `notes-${++added.current}`, header: "Notes", editable: true };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  return (
    <DataGrid
      label="Accounts"
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      selectable
      resizable
      reorderable
      height={420}
      loading={loading}
      onEndReached={loadMore}
      onCellEdit={(rowKey, columnKey, value) => setRows((list) => list.map((row) => (row.id === rowKey ? { ...row, [columnKey]: value } : row)))}
      onColumnRename={(key, header) => setColumns((list) => list.map((column) => (column.key === key ? { ...column, header } : column)))}
      onInsertColumn={insertColumn}
      onDeleteColumn={(key) => setColumns((list) => list.filter((column) => column.key !== key))}
      onInsertRow={insertRow}
      onDeleteRow={(key) => setRows((list) => list.filter((row) => row.id !== key))}
    />
  );
}
