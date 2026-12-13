/* The same scene as Kiln's expanding-search demo, built from the UI Stacks original. */
import { ExpandingSearch } from "../components/text-entry/expanding-search";
import { useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const CUSTOMERS = [
  { name: "Juniper Labs", plan: "Scale", mrr: 1200 },
  { name: "Fernhill Design Co.", plan: "Team", mrr: 480 },
  { name: "Copperleaf Bakery", plan: "Starter", mrr: 90 },
  { name: "Harbor & Pine", plan: "Team", mrr: 480 },
  { name: "Bluebell Dental", plan: "Starter", mrr: 90 },
  { name: "Oakridge Freight", plan: "Scale", mrr: 1200 },
];

export default function ExpandingSearchDemo() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = CUSTOMERS.filter((c) => !q || c.name.toLowerCase().includes(q) || c.plan.toLowerCase().includes(q));
  const total = rows.reduce((sum, c) => sum + c.mrr, 0);
  return (
    <div className="w-full max-w-[360px] rounded-[20px] bg-surface p-3 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-3 pl-1">
        <p className="shrink-0 text-[14px] font-medium text-fg">Customers</p>
        <ExpandingSearch
          side="end"
          width={220}
          value={query}
          onValueChange={setQuery}
          results={rows.length}
          placeholder="Search customers"
          aria-label="Search customers"
          className="flex-1"
        />
      </div>
      <ul className="mt-2 flex flex-col">
        {rows.map((c) => (
          <li key={c.name} className="flex h-8 items-center justify-between gap-3 px-1 text-[13px]">
            <span className="truncate text-fg">{c.name}</span>
            <span className="shrink-0 tabular-nums text-fg-muted">
              {c.plan} · {usd(c.mrr).replace(".00", "")}/mo
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="px-1 py-2 text-[13px] text-fg-muted">No customers match “{query.trim()}”.</li>}
      </ul>
      <p className="mt-1 flex justify-between border-t border-border px-1 pt-2 text-[13px] text-fg-muted">
        <span>{count(rows.length, "customer", "customers")}</span>
        <span className="tabular-nums">{usd(total).replace(".00", "")}/mo</span>
      </p>
    </div>
  );
}
