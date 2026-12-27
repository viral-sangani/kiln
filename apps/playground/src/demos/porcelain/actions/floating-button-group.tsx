"use client";

import { FloatingButtonGroup, type FloatingButtonGroupItem } from "@kiln/ui/porcelain";
import { Check, Link, Play, Redo2, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function FloatingButtonGroupDemo() {
  const [presenting, setPresenting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [last, setLast] = useState("Nothing yet");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const items: FloatingButtonGroupItem[] = [
    { id: "undo", label: "Undo", icon: <Undo2 />, iconOnly: true, shortcut: ["⌘", "Z"] },
    { id: "redo", label: "Redo", icon: <Redo2 />, iconOnly: true, shortcut: ["⇧", "⌘", "Z"] },
    { type: "separator" },
    { id: "present", label: "Present", icon: <Play />, pressed: presenting, onSelect: () => setPresenting((p) => !p) },
    { id: "share", label: copied ? "Copied" : "Share", icon: copied ? <Check /> : <Link />, reserveLabels: ["Copied"], onSelect: () => setCopied(true) },
  ];

  return (
    <div className="flex flex-col items-center gap-3">
      <FloatingButtonGroup aria-label="Board actions" variant="floating" items={items} onAction={(id) => setLast(id)} />
      <p className="text-caption text-ink-muted">Last action: {last}</p>
    </div>
  );
}
