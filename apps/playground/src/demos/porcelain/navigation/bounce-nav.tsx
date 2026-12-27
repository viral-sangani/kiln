"use client";

import { useState } from "react";
import { BounceNav, type BounceNavItem } from "@kilnui/react/porcelain";
import { Archive, FileSignature, Images, Inbox, Landmark, Wrench } from "lucide-react";

/* Bounce nav: the sections of a photo archive's back office. The dot hops along an arc to the one you pick. */
const SECTIONS: BounceNavItem[] = [
  { id: "inbox", label: "New arrivals", icon: <Inbox /> },
  { id: "collection", label: "Collection", icon: <Images /> },
  { id: "loans", label: "Loans", icon: <Landmark /> },
  { id: "conservation", label: "Conservation", icon: <Wrench /> },
  { id: "rights", label: "Rights requests", icon: <FileSignature /> },
  { id: "deaccession", label: "Deaccessions", icon: <Archive />, disabled: true },
];

const SUMMARY: Record<string, { heading: string; line: string }> = {
  inbox: { heading: "14 new arrivals", line: "The Okoro bequest: glass negatives waiting to be numbered." },
  collection: { heading: "38,412 photographs", line: "1,906 still need a caption; 212 were scanned this week." },
  loans: { heading: "3 loans out", line: "Harbour Lives returns from the Maritime Museum on 14 March." },
  conservation: { heading: "6 in treatment", line: "Plate 1912-041 is drying after its silver mirroring was cleaned." },
  rights: { heading: "9 requests", line: "A publisher asks to reproduce Mill Street in Snow on a book cover." },
};

export default function BounceNavDemo() {
  const [section, setSection] = useState("collection");
  const now = SUMMARY[section] ?? SUMMARY.collection!;
  return (
    <div className="flex w-full max-w-lg flex-col gap-4 rounded-panel bg-panel p-3 shadow-resting sm:flex-row sm:gap-5">
      <BounceNav aria-label="Archive" items={SECTIONS} value={section} onValueChange={setSection} className="shrink-0 sm:w-48" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 border-t border-line-soft px-1 pt-3 sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0">
        <p className="text-title-sm font-semibold text-ink">{now.heading}</p>
        <p className="text-body text-ink-muted">{now.line}</p>
      </div>
    </div>
  );
}
