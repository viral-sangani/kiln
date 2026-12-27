"use client";

import { useState } from "react";
import { MorphingSearch, type MorphingSearchResult } from "@kiln/ui/porcelain";
import { Calendar, LayoutDashboard, Receipt, Settings, Users } from "lucide-react";

/* Morphing search: one bar, two modes. With `results` it is a quick switcher; without, Enter turns terms into filter chips. */
const PAGES: MorphingSearchResult[] = [
  { id: "dashboard", title: "Dashboard", description: "Today's numbers at a glance", icon: <LayoutDashboard />, keywords: ["home", "overview"] },
  { id: "invoices", title: "Invoices", description: "Sent, paid and overdue", icon: <Receipt />, keywords: ["billing", "payments"] },
  { id: "calendar", title: "Calendar", description: "Meetings and deadlines", icon: <Calendar />, keywords: ["schedule", "events"] },
  { id: "people", title: "People", description: "Your team and guests", icon: <Users />, keywords: ["members", "contacts"] },
  { id: "settings", title: "Settings", description: "Workspace and account", icon: <Settings />, keywords: ["preferences", "account"] },
];

const ORDER_TERMS = ["Paid", "Refunded", "Pending", "Express shipping", "Gift wrap", "Over $100", "Returning customer"];

export default function MorphingSearchDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>(["Paid"]);
  return (
    <div className="grid w-full gap-10 md:grid-cols-2">
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Pick a result</p>
        <MorphingSearch results={PAGES} onSelect={(page) => setOpened(page.title)} placeholder="Jump to…" label="Jump to a page" />
        <p className="h-5 text-label text-ink-muted" aria-live="polite">
          {opened ? `Opened ${opened}` : ""}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Filter with chips</p>
        <MorphingSearch suggestions={ORDER_TERMS} chips={filters} onChipsChange={setFilters} defaultRecents={["Pending"]} placeholder="Filter orders" maxChips={4} name="filter" />
        <p className="h-5 text-label text-ink-muted">{filters.length ? `${filters.length} of 4 filters` : "No filters"}</p>
      </div>
    </div>
  );
}
