"use client";

import { useId, useRef } from "react";
import { ScrollToButton } from "@kilnui/react/porcelain";
import { ArrowDown, ArrowUp } from "lucide-react";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Scroll-to button ───────────────────────────────────────────────────────────────────────────
const SECTIONS = [
  { id: "setup", title: "Set up", body: "Install the CLI, then run the setup once per machine. It links the command and the agent skill." },
  { id: "themes", title: "Themes", body: "A project uses one theme. Switching themes mostly means changing the import path." },
  { id: "pricing", title: "Pricing", body: "Free for personal projects. Teams pay per seat, billed monthly or yearly." },
];

export default function ScrollToButtonDemo() {
  const box = useRef<HTMLDivElement>(null);
  const pricing = useRef<HTMLElement>(null);
  const id = useId();
  return (
    <div ref={box} role="region" aria-label="Guide" tabIndex={0} className={scrollBox}>
      <div className="flex flex-col gap-3 p-5">
        <p className="text-title font-semibold leading-7 text-ink">Getting started</p>
        <p className="text-body leading-6 text-ink-muted">Everything you need for your first project, in three short sections.</p>
        <ScrollToButton to={pricing} container={box} size="sm" variant="secondary" trailingIcon={<ArrowDown />} className="self-start">
          Jump to pricing
        </ScrollToButton>
      </div>
      {SECTIONS.map((section) => (
        <section
          key={section.id}
          ref={section.id === "pricing" ? pricing : undefined}
          aria-labelledby={`${id}-${section.id}`}
          className="mx-5 mb-4 min-h-40 rounded-nested bg-inset p-4 outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <h3 id={`${id}-${section.id}`} className="text-body font-medium leading-5 text-ink">
            {section.title}
          </h3>
          <p className="mt-1 text-label leading-5 text-ink-muted">{section.body}</p>
        </section>
      ))}
      <div className="px-5 pb-5">
        <ScrollToButton to={0} container={box} focusTarget={false} size="sm" variant="ghost" leadingIcon={<ArrowUp />}>
          Back to top
        </ScrollToButton>
      </div>
    </div>
  );
}
