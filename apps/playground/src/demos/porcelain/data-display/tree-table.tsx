"use client";

import { useState } from "react";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@kiln/ui/porcelain";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ─── Tree table ─────────────────────────────────────────────────────────────────────────────────
interface BudgetLine {
  name: string;
  owner: string;
  budget: number;
  spent: number;
}

const BUDGET: TreeTableRow<BudgetLine>[] = [
  {
    id: "product",
    data: { name: "Product", owner: "Mara Okafor", budget: 184000, spent: 121500 },
    children: [
      {
        id: "design",
        data: { name: "Design", owner: "Aiko Tanaka", budget: 52000, spent: 38900 },
        children: [
          { id: "research", data: { name: "User research", owner: "Aiko Tanaka", budget: 18000, spent: 15200 } },
          { id: "design-system", data: { name: "Design system", owner: "Luis Ferreira", budget: 34000, spent: 23700 } },
        ],
      },
      {
        id: "engineering",
        data: { name: "Engineering", owner: "Jonah Weiss", budget: 132000, spent: 82600 },
        children: [
          { id: "api", data: { name: "Public API", owner: "Jonah Weiss", budget: 58000, spent: 41300 } },
          { id: "web", data: { name: "Web app", owner: "Priya Raman", budget: 46000, spent: 27900 } },
          { id: "mobile", data: { name: "Mobile app", owner: "Tomas Lindqvist", budget: 28000, spent: 13400 } },
        ],
      },
    ],
  },
  {
    id: "marketing",
    data: { name: "Marketing", owner: "Nadia Haddad", budget: 96000, spent: 71200 },
    children: [
      { id: "campaigns", data: { name: "Paid campaigns", owner: "Nadia Haddad", budget: 54000, spent: 47800 } },
      { id: "events", data: { name: "Events", owner: "Luis Ferreira", budget: 30000, spent: 18100 } },
      { id: "content", data: { name: "Content", owner: "Priya Raman", budget: 12000, spent: 5300 } },
    ],
  },
  { id: "operations", data: { name: "Operations", owner: "Tomas Lindqvist", budget: 41000, spent: 29800 } },
];

const BUDGET_COLUMNS: TreeTableColumn<BudgetLine>[] = [
  { key: "name", header: "Team", sortable: true, width: "minmax(180px, 2fr)" },
  { key: "owner", header: "Owner", hideBelow: 600 },
  { key: "budget", header: "Budget", numeric: true, sortable: true, width: 104, cell: (row) => usd0.format(row.budget) },
  { key: "spent", header: "Spent", numeric: true, sortable: true, width: 104, cell: (row) => usd0.format(row.spent) },
  {
    key: "used",
    header: "Used",
    numeric: true,
    width: 72,
    hideBelow: 480,
    sortValue: (row) => row.spent / row.budget,
    cell: (row) => <span className="text-ink-muted">{Math.round((row.spent / row.budget) * 100)}%</span>,
  },
];

export default function TreeTableDemo() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="flex w-full flex-col gap-3">
      <TreeTable
        label="Budget by team"
        rows={BUDGET}
        columns={BUDGET_COLUMNS}
        defaultExpanded={["product", "engineering"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        minWidth={420}
      />
      <p className="text-label leading-5 text-ink-muted">{selected.length ? `${selected.length} lines selected` : "Select lines to compare them. Arrow keys move and open rows."}</p>
    </div>
  );
}
