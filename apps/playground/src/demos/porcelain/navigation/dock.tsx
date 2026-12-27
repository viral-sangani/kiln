"use client";

import { useState } from "react";
import { Dock, DockItem, DockSeparator } from "@kilnui/react/porcelain";
import { BookImage, CalendarDays, Images, Landmark, ScanLine, Settings, Trash2 } from "lucide-react";

/* Dock: a cataloguer's tools, with tooltips and a highlight that glides to the open one. Hover it slowly to see it
   magnify. */
const TOOLS = [
  { id: "collection", label: "Collection", icon: <Images /> },
  { id: "albums", label: "Albums", icon: <BookImage /> },
  { id: "scans", label: "Scan queue", icon: <ScanLine /> },
  { id: "loans", label: "Loans", icon: <Landmark /> },
  { id: "exhibitions", label: "Exhibitions", icon: <CalendarDays /> },
];

export default function DockDemo() {
  const [open, setOpen] = useState("collection");
  return (
    <div className="flex min-h-40 w-full min-w-0 items-end justify-center pb-2">
      <Dock aria-label="Archive tools" magnify>
        {TOOLS.map((tool) => (
          <DockItem key={tool.id} label={tool.label} active={open === tool.id} onClick={() => setOpen(tool.id)}>
            {tool.icon}
          </DockItem>
        ))}
        <DockSeparator />
        <DockItem label="Settings" active={open === "settings"} onClick={() => setOpen("settings")}>
          <Settings />
        </DockItem>
        <DockItem label="Deleted records" disabled>
          <Trash2 />
        </DockItem>
      </Dock>
    </div>
  );
}
