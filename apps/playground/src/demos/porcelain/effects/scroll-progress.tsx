"use client";

import { ScrollProgress } from "@kilnui/react/porcelain";
import { useRef } from "react";

/* Scroll progress: how far a visitor is through an observing guide, as a bar along the top and a ring in its header. */
const GUIDE = [
  "Start with Cassiopeia, the W of five bright stars on the far side of the Pole Star from the Plough.",
  "The right-hand V of the W points down and to the left. Follow it about three times its own length.",
  "There, in binoculars, is a long smudge of light: the Andromeda Galaxy, 2.5 million light years away.",
  "It is wider than six full Moons, but only its bright middle shows. Look a little to one side of it and it grows.",
  "On our 40 cm telescope you can also pick out its two small companions, M32 and M110.",
];

export default function ScrollProgressDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-md">
      <ScrollProgress container={box} fixed={false} className="rounded-t-panel" />
      <div
        ref={box}
        role="region"
        aria-label="Observing guide"
        tabIndex={0}
        className="relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-panel px-5 py-3 shadow-[0_1px_0_var(--kiln-line-soft)]">
          <p className="truncate text-body font-medium leading-5 text-ink">Finding the Andromeda Galaxy</p>
          <ScrollProgress variant="circle" container={box} size={24} />
        </div>
        <div className="flex flex-col gap-4 px-5 py-4 text-body leading-6 text-ink-muted">
          {GUIDE.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
