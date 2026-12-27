"use client";

import { useState } from "react";
import { PreviewRail, type PreviewRailItem } from "@kiln/ui/porcelain";
import { BookOpen } from "lucide-react";

/* Preview rail: ticks beside a long guide. Point at or tab to a tick to preview its section; pick it to go there. */
const GUIDE: PreviewRailItem[] = [
  { id: "intro", label: "Introduction", description: "What the toolkit does and who it is for." },
  { id: "install", label: "Installation", description: "Add the package and import the styles." },
  { id: "config", label: "Configuration", description: "Options for paths, themes and output." },
  { id: "theming", label: "Theming", description: "Change colours, radii and type with tokens." },
  { id: "deploy", label: "Deployment", description: "Build for production and ship it." },
  { id: "faq", label: "FAQ", description: "Answers to the questions people ask most." },
];

export default function PreviewRailDemo() {
  const [section, setSection] = useState("intro");
  const current = GUIDE.find((item) => item.id === section) ?? GUIDE[0]!;
  return (
    <PreviewRail aria-label="Guide sections" items={GUIDE} value={section} onValueChange={setSection} className="max-w-xl">
      <article className="flex h-full flex-col justify-center gap-2 rounded-panel bg-panel p-6 shadow-resting">
        <p className="flex items-center gap-2 text-caption font-medium text-ink-muted">
          <BookOpen aria-hidden className="size-3.5" /> Guide
        </p>
        <h3 className="text-title font-semibold text-ink">{current.label}</h3>
        <p className="text-body text-ink-muted">{current.description}</p>
      </article>
    </PreviewRail>
  );
}
