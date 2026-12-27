"use client";

import { useRef } from "react";
import { ScrollReveal, ScrollRevealTitle } from "@kiln/ui/porcelain";
import { ArrowDown, Layers, Lock, Zap } from "lucide-react";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Scroll reveal ──────────────────────────────────────────────────────────────────────────────
const FEATURES = [
  { title: "Instant previews", body: "Every branch gets its own link in seconds.", icon: <Zap size={18} /> },
  { title: "Layered reviews", body: "Comments sit on the exact pixel they are about.", icon: <Layers size={18} /> },
  { title: "Locked releases", body: "Nothing ships until two people approve it.", icon: <Lock size={18} /> },
];

export default function ScrollRevealDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} role="region" aria-label="Product tour" tabIndex={0} className={scrollBox}>
      <div className="flex h-56 flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-body leading-5 text-ink-muted">Scroll inside this panel</p>
        <ArrowDown size={18} className="text-ink-faint" aria-hidden />
      </div>
      <div className="flex flex-col gap-4 px-5 pb-8">
        <ScrollRevealTitle root={box} text="Everything your team ships, in one place" titleClassName="text-heading font-semibold leading-8 tracking-tight" />
        <div className="grid gap-3 sm:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <ScrollReveal key={feature.title} root={box} delay={index * 0.08} className="rounded-nested bg-inset p-4">
              <span className="text-ink-muted" aria-hidden>
                {feature.icon}
              </span>
              <h3 className="mt-2 text-body font-medium leading-5 text-ink">{feature.title}</h3>
              <p className="mt-1 text-label leading-5 text-ink-muted">{feature.body}</p>
            </ScrollReveal>
          ))}
        </div>
        <ScrollRevealTitle root={box} as="h3" variant="wipe" text="Ready when you are." titleClassName="text-title font-semibold leading-7" />
      </div>
    </div>
  );
}
