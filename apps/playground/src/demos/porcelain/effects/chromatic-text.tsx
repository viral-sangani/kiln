"use client";

import { ChromaticText } from "@kilnui/react/porcelain";

/* Chromatic text: a headline whose last word is swept in by an edge of colour, one sight after another, resting on the last. */
export default function ChromaticTextDemo() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3 rounded-panel bg-panel p-6 shadow-resting">
      <h2 className="m-0 text-display-sm font-semibold leading-9 tracking-tight text-ink">
        <ChromaticText prefix="Tonight, see" words={["Jupiter's moons", "the Orion Nebula", "the Pleiades", "Saturn's rings"]} hold={0.6} duration={1.1} />
      </h2>
      <p className="max-w-[44ch] text-body leading-6 text-ink-muted">Clear skies from nine. Our guides will point the big telescope at whatever is highest.</p>
    </div>
  );
}
