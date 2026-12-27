"use client";

import { ButtonGroup, type ButtonGroupItem } from "@kiln/ui/porcelain";
import { Archive, Check, Copy, Download, Link, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function ButtonGroupDemo() {
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [note, setNote] = useState("Quarterly plan.pdf");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const items: ButtonGroupItem[] = [
    { id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], icon: copied ? <Check /> : <Link />, onSelect: () => setCopied(true) },
    { id: "duplicate", label: "Duplicate", icon: <Copy />, onSelect: () => setNote("Quarterly plan (copy).pdf") },
    { id: "download", label: "Download", icon: <Download />, onSelect: () => setNote("Downloading Quarterly plan.pdf") },
  ];
  const zoomItems: ButtonGroupItem[] = [
    { id: "out", label: "Zoom out", icon: <Minus />, iconOnly: true, disabled: zoom <= 50, onSelect: () => setZoom((z) => Math.max(50, z - 25)) },
    { id: "level", label: `Zoom ${zoom}%`, content: `${zoom}%`, onSelect: () => setZoom(100) },
    { id: "in", label: "Zoom in", icon: <Plus />, iconOnly: true, disabled: zoom >= 200, onSelect: () => setZoom((z) => Math.min(200, z + 25)) },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <ButtonGroup
        aria-label="Document actions"
        items={items}
        menu={{
          label: "More actions",
          items: [
            { id: "rename", label: "Rename", onSelect: () => setNote("Renaming Quarterly plan.pdf") },
            { id: "archive", label: "Archive", icon: <Archive />, onSelect: () => setNote("Archived Quarterly plan.pdf") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setNote("Deleted Quarterly plan.pdf") },
          ],
        }}
      />
      <ButtonGroup aria-label="Zoom" variant="solid" size="sm" items={zoomItems} />
      <p className="text-caption text-ink-muted">{note}</p>
    </div>
  );
}
