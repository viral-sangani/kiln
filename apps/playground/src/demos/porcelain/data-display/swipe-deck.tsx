"use client";

import { SwipeDeck, type SwipeDeckDecision } from "@kilnui/react/porcelain";
import { Heart, X } from "lucide-react";
import { useState } from "react";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */
function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${y} C ${width * (0.2 + shift)} ${y - rise} ${width * (0.4 + shift)} ${y + rise * 0.6} ${width * 0.6} ${y - rise * 0.3} S ${width * 0.9} ${y - rise} ${width} ${y} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.32}" r="${Math.min(width, height) * 0.08}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Swipe deck: triage talk proposals for a meetup, keeping or passing each. */
const TALKS = [
  { id: "t1", label: "Shipping a design system to six teams", speaker: "Noor Haddad", track: "Design", sky: 250, land: 160 },
  { id: "t2", label: "What our on-call rota taught us", speaker: "Felix Brandt", track: "Operations", sky: 20, land: 60 },
  { id: "t3", label: "Typed SQL without an ORM", speaker: "Amara Osei", track: "Backend", sky: 200, land: 120 },
  { id: "t4", label: "Animating with springs, not curves", speaker: "Kenji Mori", track: "Frontend", sky: 300, land: 200 },
  { id: "t5", label: "Accessibility audits on a budget", speaker: "Lucía Ferrer", track: "Design", sky: 80, land: 140 },
];

export default function SwipeDeckDemo() {
  const [decisions, setDecisions] = useState<SwipeDeckDecision[]>([]);
  const kept = decisions.filter((d) => d.direction === "right").length;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <SwipeDeck
        label="Talk proposals"
        items={TALKS}
        value={decisions}
        onValueChange={setDecisions}
        labels={{ left: "Pass", right: "Keep" }}
        leftIcon={<X />}
        rightIcon={<Heart />}
        renderCard={(talk) => (
          <div className="flex size-full flex-col">
            <img src={landscape(talk.sky, talk.land, 800, 500)} alt="" draggable={false} className="block aspect-[8/5] w-full object-cover" />
            <div className="flex flex-1 flex-col gap-1 p-4">
              <span className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">{talk.track}</span>
              <span className="text-title-sm font-medium leading-snug text-ink">{talk.label}</span>
              <span className="mt-auto text-label text-ink-muted">{talk.speaker}</span>
            </div>
          </div>
        )}
      />
      <p className="text-label text-ink-muted">
        {kept} kept · {decisions.length - kept} passed · {TALKS.length - decisions.length} to go
      </p>
    </div>
  );
}
