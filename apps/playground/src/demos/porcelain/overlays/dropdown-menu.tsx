"use client";

import { Button, IconButton } from "@kiln/ui/porcelain";
import { useState } from "react";
import { Copy } from "lucide-react";
import { DropdownMenu, type DropdownMenuEntry } from "@kiln/ui/porcelain";
import {
  ArrowDownUp,
  FileText,
  Folder,
  Link2,
  Mail,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";

/* Dropdown menu: a file's actions behind a "⋯" button, and a View menu with checkbox and radio rows. */
const FOLDERS = ["Roadmaps", "Board updates", "Archive 2025"];

const FILE_ACTIONS: DropdownMenuEntry[] = [
  { id: "rename", label: "Rename", icon: <Pencil />, shortcut: ["⌘", "R"] },
  { id: "duplicate", label: "Duplicate", icon: <Copy />, shortcut: ["⌘", "D"] },
  {
    type: "sub",
    id: "move",
    label: "Move to",
    icon: <Folder />,
    items: FOLDERS.map((name) => ({ id: `move:${name}`, label: name })),
  },
  {
    type: "sub",
    id: "share",
    label: "Share",
    icon: <Share2 />,
    items: [
      { id: "copy-link", label: "Copy link", icon: <Link2 />, description: "Anyone in the workspace can view" },
      { id: "email", label: "Send by email", icon: <Mail /> },
    ],
  },
  { type: "separator" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", description: "Moves it to the trash for 30 days" },
];

const SORTS = [
  { value: "name", label: "Name" },
  { value: "edited", label: "Last edited" },
  { value: "size", label: "Size" },
];

const FILES = [
  { name: "Q3 planning", edited: "2 hours ago", size: "48 KB" },
  { name: "Hiring plan", edited: "Yesterday", size: "112 KB" },
  { name: "Launch checklist", edited: "Mon", size: "16 KB" },
];

export default function DropdownMenuDemo() {
  const [sort, setSort] = useState("edited");
  const [showSizes, setShowSizes] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [last, setLast] = useState("");
  const view: DropdownMenuEntry[] = [
    { type: "radio", id: "sort", label: "Sort by", value: sort, onValueChange: setSort, options: SORTS },
    { type: "separator" },
    { type: "checkbox", id: "sizes", label: "Show file sizes", checked: showSizes, onCheckedChange: setShowSizes },
    { type: "checkbox", id: "pinned", label: "Pinned first", checked: pinned, onCheckedChange: setPinned },
  ];
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-body font-medium text-ink">Documents</p>
        <DropdownMenu
          align="end"
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<ArrowDownUp />}>
              View
            </Button>
          }
          items={view}
        />
      </div>
      <ul className="flex flex-col rounded-panel bg-panel p-1 shadow-hairline">
        {FILES.map((file) => (
          <li key={file.name} className="flex items-center gap-3 rounded-control px-2.5 py-2">
            <FileText aria-hidden size={18} className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body text-ink">{file.name}</span>
              <span className="block text-label text-ink-muted">
                {file.edited}
                {showSizes && ` · ${file.size}`}
              </span>
            </span>
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label={`Actions for ${file.name}`} size="sm">
                  <MoreHorizontal />
                </IconButton>
              }
              items={FILE_ACTIONS}
              onAction={(id) => setLast(`${id.replace(/^move:/, "Move to ")} · ${file.name}`)}
            />
          </li>
        ))}
      </ul>
      <p className="text-label text-ink-muted" aria-live="polite">
        {last ? `Picked: ${last}` : `Sorted by ${SORTS.find((s) => s.value === sort)?.label.toLowerCase()}`}
      </p>
    </div>
  );
}
