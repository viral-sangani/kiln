"use client";

import { ScrollReveal, ScrollRevealTitle } from "@kilnui/react/porcelain";
import { Accessibility, Moon, Thermometer } from "lucide-react";
import { useRef } from "react";

/* Scroll reveal: a visit page whose section title and cards rise into place as they scroll into view. */
const TIPS = [
  { title: "Come after dark", body: "Doors open 30 minutes after sunset, so your eyes adjust on the walk up.", icon: <Moon size={18} /> },
  { title: "Dress for outside", body: "The dome is open to the sky and as cold as the hillside.", icon: <Thermometer size={18} /> },
  { title: "Step-free dome", body: "A ramp and a low eyepiece are ready for wheelchair users.", icon: <Accessibility size={18} /> },
];

export default function ScrollRevealDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      role="region"
      aria-label="Plan your visit"
      tabIndex={0}
      className="@container relative h-72 w-full max-w-2xl overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal"
    >
      <div className="flex flex-col gap-1 p-5">
        <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Plan your visit</p>
        <p className="text-title font-semibold leading-7 text-ink">An evening at Kestrel Ridge</p>
        <p className="text-body leading-5 text-ink-muted">Two hours, three telescopes, one very dark sky.</p>
      </div>
      <div className="flex flex-col gap-4 px-5 pb-8">
        <ScrollRevealTitle root={box} text="Before you come" titleClassName="text-heading font-semibold leading-8 tracking-tight text-ink" />
        <div className="grid gap-3 @xl:grid-cols-3">
          {TIPS.map((tip, index) => (
            <ScrollReveal key={tip.title} root={box} delay={index * 0.08} className="rounded-nested bg-inset p-4">
              <span className="text-ink-muted" aria-hidden>
                {tip.icon}
              </span>
              <h3 className="mt-2 text-body font-medium leading-5 text-ink">{tip.title}</h3>
              <p className="mt-1 text-label leading-5 text-ink-muted">{tip.body}</p>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
