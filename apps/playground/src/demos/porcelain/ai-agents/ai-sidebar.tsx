"use client";

import { AiSidebar, type AiSidebarItem } from "@kiln/ui/porcelain";
import { Trash2 } from "lucide-react";
import { useState } from "react";

const AI_TREE: AiSidebarItem[] = [
  {
    id: "proj-launch",
    label: "Launch plan",
    kind: "project",
    children: [
      { id: "doc-brief", label: "Campaign brief", kind: "file" },
      { id: "doc-timeline", label: "Timeline and owners for the spring launch", kind: "file" },
      { id: "bm-competitors", label: "Competitor pricing", kind: "bookmark" },
    ],
  },
  {
    id: "folder-research",
    label: "Research",
    kind: "folder",
    children: [
      { id: "doc-interviews", label: "Interview notes", kind: "file" },
      { id: "doc-survey", label: "Survey results", kind: "file" },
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
  const [active, setActive] = useState("doc-brief");
  return (
    <div className="flex w-full max-w-72 flex-col gap-2 rounded-panel bg-panel p-2 shadow-resting">
      <p className="px-2.5 pt-1 text-caption font-medium text-ink-muted">Workspace</p>
      <AiSidebar
        items={items}
        onItemsChange={setItems}
        activeId={active}
        onActiveChange={setActive}
        defaultExpandedIds={["proj-launch"]}
        onMove={() => new Promise((resolve) => setTimeout(resolve, 300))}
        menuItems={(item, entries) => [...entries, { type: "separator", id: "delete-sep" }, { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setItems((now) => withoutItem(now, item.id)) }]}
      />
    </div>
  );
}
