"use client";

import { useRef } from "react";
import { Parallax } from "@kiln/ui/porcelain";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Parallax ───────────────────────────────────────────────────────────────────────────────────
export default function ParallaxDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} role="region" aria-label="Parallax preview" tabIndex={0} className={scrollBox}>
      <div className="h-24" />
      <div className="relative mx-5 h-64 overflow-hidden rounded-nested bg-inset">
        <Parallax container={box} speed={-0.4} className="absolute inset-x-6 top-10 h-28 rounded-nested bg-signal-wash" aria-hidden />
        <Parallax container={box} speed={0.35} className="absolute right-8 top-28 size-20 rounded-full bg-ai-wash" aria-hidden />
        <div className="relative flex h-full flex-col justify-end gap-1 p-5">
          <p className="text-title font-semibold leading-7 text-ink">Depth without a 3D engine</p>
          <p className="text-body leading-5 text-ink-muted">The shapes behind this text drift at their own pace.</p>
        </div>
      </div>
      <div className="h-48" />
    </div>
  );
}
