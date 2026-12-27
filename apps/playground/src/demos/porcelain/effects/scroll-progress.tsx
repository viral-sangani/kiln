"use client";

import { useRef } from "react";
import { ScrollProgress } from "@kiln/ui/porcelain";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Scroll progress ────────────────────────────────────────────────────────────────────────────
const ARTICLE = [
  "Release notes are the one document every customer reads. They are also the one most teams write last, in a hurry, from memory.",
  "We started drafting ours from merged pull requests instead. Each one already says what changed and why; the draft only has to group them and drop the internal ones.",
  "The first week saved us about two hours. The second week, the notes got better, because the review was about wording rather than recall.",
  "Three habits made it stick: titles written for customers, one label per change, and a reviewer who was not on the project.",
  "None of this needs a tool. A shared template and fifteen minutes on Friday will take you most of the way.",
];

export default function ScrollProgressDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full">
      <ScrollProgress container={box} fixed={false} className="rounded-t-panel" />
      <div ref={box} role="region" aria-label="Article" tabIndex={0} className={scrollBox}>
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-panel px-5 py-3 shadow-[0_1px_0_var(--kiln-line-soft)]">
          <p className="truncate text-body font-medium leading-5 text-ink">Writing release notes in fifteen minutes</p>
          <ScrollProgress variant="circle" container={box} size={24} />
        </div>
        <div className="flex flex-col gap-4 px-5 py-4 text-body leading-6 text-ink-muted">
          {ARTICLE.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
