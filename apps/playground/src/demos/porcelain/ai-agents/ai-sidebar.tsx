"use client";

import { AiSidebar, type AiSidebarItem } from "@kilnui/react/porcelain";
import { Trash2 } from "lucide-react";
import { useState } from "react";

const AI_TREE: AiSidebarItem[] = [
  {
    id: "proj-catalogue",
    label: "shelfmark/catalogue",
    kind: "project",
    children: [
      { id: "chat-holds", label: "Holds skipped across branches", kind: "file" },
      { id: "chat-marc", label: "Import MARC records from the state union catalogue", kind: "file" },
      { id: "bm-issue", label: "Issue #1184", kind: "bookmark" },
    ],
  },
  {
    id: "folder-notes",
    label: "Notes",
    kind: "folder",
    children: [
      { id: "doc-loan-rules", label: "Loan rules from January", kind: "file" },
      { id: "doc-branch-codes", label: "Branch codes", kind: "file" },
    ],
  },
  { id: "folder-archive", label: "Archive", kind: "folder", children: [], disabled: true },
  { id: "doc-scratch", label: "Scratchpad", kind: "file" },
];

function withoutItem(items: AiSidebarItem[], id: string): AiSidebarItem[] {
  return items.filter((item) => item.id !== id).map((item) => (item.children ? { ...item, children: withoutItem(item.children, id) } : item));
}

export default function AiSidebarDemo() {
  const [items, setItems] = useState(AI_TREE);
  const [active, setActive] = useState("chat-holds");
  return (
    <div className="flex w-full max-w-72 flex-col gap-2 rounded-panel bg-panel p-2 shadow-resting">
      <p className="px-2.5 pt-1 text-caption font-medium text-ink-muted">Workspace</p>
      <AiSidebar
        items={items}
        onItemsChange={setItems}
        activeId={active}
        onActiveChange={setActive}
        defaultExpandedIds={["proj-catalogue"]}
        onMove={() => new Promise((resolve) => setTimeout(resolve, 300))}
        menuItems={(item, entries) => [...entries, { type: "separator", id: "delete-sep" }, { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setItems((now) => withoutItem(now, item.id)) }]}
      />
    </div>
  );
}
