"use client";

import { Parallax } from "@kiln/ui/porcelain";
import { useRef } from "react";

/* Parallax: an observatory page's header, where the hills, the dome and the sky drift at their own pace as it scrolls. */
export default function ParallaxDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      role="region"
      aria-label="Observatory page"
      tabIndex={0}
      className="relative h-72 w-full overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal"
    >
      <div className="relative h-80 overflow-hidden bg-inset">
        {/* The sky moves least, the hills most, as distant things do. */}
        <Parallax container={box} speed={-0.15} className="absolute inset-x-0 top-6 flex justify-around text-ink-faint" aria-hidden>
          {["·", "✦", "·", "·", "✦", "·"].map((star, i) => (
            <span key={i} className={i % 2 ? "mt-8" : ""}>
              {star}
            </span>
          ))}
        </Parallax>
        <Parallax container={box} speed={0.2} className="absolute end-10 top-20 size-14 rounded-full bg-panel shadow-resting" aria-hidden />
        <Parallax container={box} speed={0.45} className="absolute inset-x-0 bottom-0 h-28" aria-hidden>
          <div className="absolute start-1/4 bottom-10 h-12 w-16 rounded-t-full bg-rail-strong" />
          <div className="absolute inset-x-0 bottom-0 h-14 rounded-t-[50%] bg-rail" />
        </Parallax>
        <div className="relative flex h-full flex-col justify-end gap-1 p-5">
          <p className="text-title font-semibold leading-7 text-ink">Kestrel Ridge Observatory</p>
          <p className="text-body leading-5 text-ink-muted">412 m up, 40 km from the nearest city lights.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 p-5 text-body leading-6 text-ink-muted">
        <p>We run open nights every clear Friday and Saturday, all year round.</p>
        <p>Bring warm clothes: the dome is open to the sky and as cold as the night outside.</p>
      </div>
    </div>
  );
}
