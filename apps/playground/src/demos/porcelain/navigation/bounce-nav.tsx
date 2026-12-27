"use client";

import { useState } from "react";
import { BounceNav, type BounceNavItem } from "@kiln/ui/porcelain";
import { BarChart3, Home, Inbox, ListTodo, Pencil, Pin } from "lucide-react";

/* Bounce nav: a sidebar list whose dot hops along an arc to the page you pick. */
const SIDEBAR: BounceNavItem[] = [
  { id: "today", label: "Today", icon: <Home /> },
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "tasks", label: "My tasks", icon: <ListTodo /> },
  { id: "notes", label: "Notes", icon: <Pencil /> },
  { id: "pinned", label: "Pinned", icon: <Pin /> },
  { id: "reports", label: "Reports", icon: <BarChart3 />, disabled: true },
];

export default function BounceNavDemo() {
  const [page, setPage] = useState("today");
  return (
    <div className="flex w-full max-w-sm gap-6">
      <BounceNav aria-label="Workspace" items={SIDEBAR} value={page} onValueChange={setPage} className="w-44 shrink-0" />
      <p className="self-center text-body text-ink-muted">
        Showing <span className="font-medium text-ink">{SIDEBAR.find((item) => item.id === page)?.label}</span>
      </p>
    </div>
  );
}
