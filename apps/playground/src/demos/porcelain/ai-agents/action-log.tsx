"use client";

import { ActionLog, type ActionLogItem } from "@kilnui/react/porcelain";
import { CalendarDays, Inbox, Receipt, Sprout } from "lucide-react";

/* A plant shop assistant's morning. The newest two can still be taken back. */
const LOG: ActionLogItem[] = [
  { id: "pay-fernhill", title: "Paid Fernhill Nursery $312.50", detail: "Till · just now", icon: <Receipt />, color: "oklch(0.72 0.18 42)", undoable: true },
  { id: "move-visit", title: "Moved the Okafor visit to Friday", detail: "Diary · 9:40 AM", icon: <CalendarDays />, color: "oklch(0.86 0.15 92)", undoable: true },
  { id: "replies", title: "Drafted 6 replies", detail: "Inbox · 9:12 AM", icon: <Inbox />, color: "oklch(0.8 0.09 300)" },
  { id: "reorder-peat", title: "Reordered 40 bags of compost", detail: "Stock · 8:55 AM", icon: <Sprout />, color: "oklch(0.34 0.06 155)", ink: "light" },
];

export default function ActionLogDemo() {
  return (
    <div className="w-full max-w-sm rounded-panel-lg bg-panel p-4 shadow-resting">
      <ActionLog items={LOG} aria-label="Done today" />
    </div>
  );
}
