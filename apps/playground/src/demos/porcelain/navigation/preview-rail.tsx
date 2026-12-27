"use client";

import { useState } from "react";
import { PreviewRail, type PreviewRailItem } from "@kilnui/react/porcelain";

/* Preview rail: ticks beside a long exhibition catalogue. Point at or tab to a tick to preview its section; pick it
   to go there. */
const CATALOGUE: PreviewRailItem[] = [
  { id: "foreword", label: "Foreword", description: "Why a fishing town kept 38,000 photographs of itself." },
  { id: "marsh", label: "Edith Marsh", description: "The harbourmaster's daughter who bought a camera in 1904." },
  { id: "fleet", label: "The herring fleet", description: "Forty years of boats, nets and the women who gutted the catch." },
  { id: "plates", label: "Glass and silver", description: "How the negatives were made, stored and nearly lost." },
  { id: "town", label: "The town changes", description: "Mill Street before and after the 1953 flood." },
  { id: "list", label: "List of works", description: "All 86 photographs in the exhibition, with plate numbers." },
];

export default function PreviewRailDemo() {
  const [section, setSection] = useState("fleet");
  const current = CATALOGUE.find((item) => item.id === section) ?? CATALOGUE[0]!;
  const at = CATALOGUE.indexOf(current) + 1;
  return (
    <PreviewRail aria-label="Catalogue sections" items={CATALOGUE} value={section} onValueChange={setSection} className="max-w-xl">
      <article className="flex h-full flex-col justify-center gap-2 rounded-panel bg-panel p-6 shadow-resting">
        <p className="text-caption font-medium tabular-nums text-ink-muted">
          Harbour Lives · {at} of {CATALOGUE.length}
        </p>
        <h3 className="text-title font-semibold text-ink">{current.label}</h3>
        <p className="text-body text-ink-muted">{current.description}</p>
      </article>
    </PreviewRail>
  );
}
