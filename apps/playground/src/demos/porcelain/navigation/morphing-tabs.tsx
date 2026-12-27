"use client";

import { useState } from "react";
import { Button, MorphingTabs, type MorphingTabsItem } from "@kilnui/react/porcelain";
import { BookImage, FileText, Image, Mail } from "lucide-react";

/* Morphing tabs: the records a cataloguer has open, as document tabs joined to their panel. Drag or Alt+arrow to
   reorder, Delete or the × to close one. */
const RECORDS: MorphingTabsItem[] = [
  {
    id: "1912-041",
    label: "Plate 1912-041",
    icon: <Image />,
    content: <Record kind="Glass negative" title="Harbour at dawn, the herring fleet in" line="Edith Marsh, 1912 · whole plate · on view in Room 3" />,
  },
  {
    id: "album-7",
    label: "Album 7",
    icon: <BookImage />,
    content: <Record kind="Album" title="The Lindqvist family, Stockholm and the coast" line="64 leaves, 212 prints · 1921–1934 · 18 captions missing" />,
  },
  {
    id: "letter",
    label: "Letter, 1974",
    icon: <Mail />,
    content: <Record kind="Correspondence" title="The Marsh family offers the negatives" line="Two pages, handwritten · links to 1,140 plates in the gift" />,
  },
  {
    id: "loan",
    label: "Loan agreement",
    icon: <FileText />,
    content: <Record kind="Loan" title="Harbour Lives, Maritime Museum" line="22 prints out until 14 March · insured value £48,000" />,
  },
];

function Record({ kind, title, line }: { kind: string; title: string; line: string }) {
  return (
    <div className="p-5">
      <p className="text-caption font-medium text-ink-muted">{kind}</p>
      <p className="mt-0.5 text-title-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-body text-ink-muted">{line}</p>
    </div>
  );
}

export default function MorphingTabsDemo() {
  const [tabs, setTabs] = useState(RECORDS);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <MorphingTabs aria-label="Open records" items={tabs} onClose={(id) => setTabs((list) => list.filter((tab) => tab.id !== id))} />
      {tabs.length < RECORDS.length && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setTabs(RECORDS)}>
          Reopen closed records
        </Button>
      )}
    </div>
  );
}
