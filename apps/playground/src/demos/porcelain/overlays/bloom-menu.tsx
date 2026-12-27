"use client";

import { useState } from "react";
import { BloomMenu, type BloomMenuItem } from "@kilnui/react/porcelain";
import { BookImage, FileText, Image, Landmark, Mail, ScanLine } from "lucide-react";

/* Bloom menu: an Add button in a photo archive that blooms into a grid of things to record. Arrow keys move through
   the grid. */
const ADD_ITEMS: BloomMenuItem[] = [
  { id: "photograph", label: "Photograph", icon: <Image /> },
  { id: "album", label: "Album", icon: <BookImage /> },
  { id: "scan", label: "Scan batch", icon: <ScanLine /> },
  { id: "letter", label: "Letter", icon: <Mail /> },
  { id: "loan", label: "Loan", icon: <Landmark /> },
  { id: "note", label: "Note", icon: <FileText /> },
];

export default function BloomMenuDemo() {
  const [added, setAdded] = useState<string | null>(null);
  return (
    <div className="flex min-h-80 w-full flex-col items-center justify-center gap-6">
      <BloomMenu items={ADD_ITEMS} onSelect={(item) => setAdded(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {added ? `New ${added.toLowerCase()} record started` : ""}
      </p>
    </div>
  );
}
