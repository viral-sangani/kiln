"use client";

import { ButtonGroup, type ButtonGroupItem } from "@kilnui/react/porcelain";
import { Archive, Check, Copy, Link, Minus, Plus, Printer, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const SCALES = [0.5, 1, 1.5, 2, 3];

export default function ButtonGroupDemo() {
  const [copied, setCopied] = useState(false);
  const [scale, setScale] = useState(1);
  const [note, setNote] = useState("Miso aubergine · serves 2");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const at = SCALES.indexOf(scale);
  const items: ButtonGroupItem[] = [
    { id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], icon: copied ? <Check /> : <Link />, onSelect: () => setCopied(true) },
    { id: "duplicate", label: "Duplicate", icon: <Copy />, onSelect: () => setNote("Miso aubergine (copy) added to your recipes") },
    { id: "print", label: "Print", icon: <Printer />, onSelect: () => setNote("Printing 1 page") },
  ];
  const scaleItems: ButtonGroupItem[] = [
    { id: "less", label: "Halve the recipe", icon: <Minus />, iconOnly: true, disabled: at <= 0, onSelect: () => setScale(SCALES[at - 1]) },
    { id: "level", label: `Scaled ${scale} times, press to reset`, content: `${scale}×`, onSelect: () => setScale(1) },
    { id: "more", label: "Scale up", icon: <Plus />, iconOnly: true, disabled: at >= SCALES.length - 1, onSelect: () => setScale(SCALES[at + 1]) },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <ButtonGroup
        aria-label="Recipe actions"
        items={items}
        menu={{
          label: "More actions",
          items: [
            { id: "rename", label: "Rename", onSelect: () => setNote("Renaming Miso aubergine") },
            { id: "archive", label: "Archive", icon: <Archive />, onSelect: () => setNote("Miso aubergine archived") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => setNote("Miso aubergine deleted") },
          ],
        }}
      />
      <ButtonGroup aria-label="Scale the recipe" variant="solid" size="sm" items={scaleItems} />
      <p role="status" className="text-caption text-ink-muted">
        {note} {scale !== 1 ? `· ingredients × ${scale}` : ""}
      </p>
    </div>
  );
}
