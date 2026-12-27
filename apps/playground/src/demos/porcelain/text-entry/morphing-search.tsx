"use client";

import { useState } from "react";
import { MorphingSearch, type MorphingSearchResult } from "@kilnui/react/porcelain";
import { Calendar, LayoutDashboard, Package, Users, Wrench } from "lucide-react";

/* Morphing search: one bar, two modes. With `results` it is a quick switcher; without, Enter turns terms into filter chips. */
const PAGES: MorphingSearchResult[] = [
  { id: "workshop", title: "Workshop", description: "Bikes on the stands today", icon: <LayoutDashboard />, keywords: ["home", "overview", "today"] },
  { id: "repairs", title: "Repairs", description: "Booked, in progress and ready", icon: <Wrench />, keywords: ["tickets", "jobs", "work orders"] },
  { id: "bookings", title: "Bookings", description: "Drop-offs and pickups", icon: <Calendar />, keywords: ["schedule", "calendar"] },
  { id: "customers", title: "Customers", description: "Riders and their bikes", icon: <Users />, keywords: ["people", "contacts"] },
  { id: "parts", title: "Parts", description: "Stock and supplier orders", icon: <Package />, keywords: ["inventory", "stock"] },
];

const REPAIR_TERMS = ["Ready to collect", "Waiting for parts", "In progress", "E-bike", "Wheel build", "Over €100", "Returning customer"];

export default function MorphingSearchDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>(["Ready to collect"]);
  return (
    <div className="grid w-full grid-cols-1 gap-10 md:grid-cols-2">
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Pick a result</p>
        <MorphingSearch results={PAGES} onSelect={(page) => setOpened(page.title)} placeholder="Jump to…" label="Jump to a page" />
        <p className="h-5 text-label text-ink-muted" aria-live="polite">
          {opened ? `Opened ${opened}` : ""}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Filter with chips</p>
        <MorphingSearch suggestions={REPAIR_TERMS} chips={filters} onChipsChange={setFilters} defaultRecents={["Waiting for parts"]} placeholder="Filter repairs" maxChips={4} name="filter" />
        <p className="h-5 text-label text-ink-muted">{filters.length ? `${filters.length} of 4 filters` : "No filters"}</p>
      </div>
    </div>
  );
}
