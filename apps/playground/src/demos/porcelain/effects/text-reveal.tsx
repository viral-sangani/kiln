"use client";

import { TextReveal } from "@kilnui/react/porcelain";

/* Text reveal: an observatory's landing headline that rises in word by word when it scrolls into view. */
export default function TextRevealDemo() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3 rounded-panel bg-panel p-6 shadow-resting">
      <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Kestrel Ridge Observatory</p>
      <TextReveal as="h2" startOnView text={"Saturn's rings, from\nour dome to your eyes"} className="max-w-[20ch] text-display-sm font-semibold leading-9 tracking-tight text-ink" />
      <TextReveal
        as="p"
        startOnView
        delay={0.35}
        text="Every clear Friday our volunteers open the 40 cm telescope to anyone who books a seat."
        className="max-w-[46ch] text-body leading-6 text-ink-muted"
      />
    </div>
  );
}
