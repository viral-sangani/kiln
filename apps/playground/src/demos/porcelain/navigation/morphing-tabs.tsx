"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/porcelain";
import { MorphingTabs, type MorphingTabsItem } from "@kiln/ui/porcelain";
import { BarChart3, CreditCard, LayoutDashboard, Users } from "lucide-react";

/* Morphing tabs: tabs that join their panel in one liquid shape. Drag or Alt+Arrow to reorder, Delete to close. */
const WORKSPACE_TABS: MorphingTabsItem[] = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard />, content: <TabBody title="Overview" text="Revenue is up 12% on last month, led by annual plans." /> },
  { id: "reports", label: "Reports", icon: <BarChart3 />, content: <TabBody title="Reports" text="Four scheduled reports go out every Monday at 8:00." /> },
  { id: "team", label: "Team", icon: <Users />, content: <TabBody title="Team" text="Nine members, two invitations waiting for an answer." /> },
  { id: "billing", label: "Billing", icon: <CreditCard />, content: <TabBody title="Billing" text="The next invoice, for $480, is due on January 3." /> },
];

function TabBody({ title, text }: { title: string; text: string }) {
  return (
    <div className="p-5">
      <p className="text-title-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-body text-ink-muted">{text}</p>
    </div>
  );
}

export default function MorphingTabsDemo() {
  const [tabs, setTabs] = useState(WORKSPACE_TABS);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <MorphingTabs aria-label="Workspace" items={tabs} onClose={(id) => setTabs((list) => list.filter((tab) => tab.id !== id))} />
      {tabs.length < WORKSPACE_TABS.length && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setTabs(WORKSPACE_TABS)}>
          Reopen closed tabs
        </Button>
      )}
    </div>
  );
}
