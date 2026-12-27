"use client";

import { Button, IconButton, SegmentedControl, ShaderBackground, type ShaderBackgroundVariant } from "@kilnui/react/porcelain";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

/* Shader background: a quiet moving band behind an observatory's open-night banner, with a way to hold it still. */
const STYLES: { value: ShaderBackgroundVariant; label: string }[] = [
  { value: "mesh", label: "Mesh" },
  { value: "waves", label: "Waves" },
  { value: "dots", label: "Dots" },
];

export default function ShaderBackgroundDemo() {
  const [variant, setVariant] = useState<ShaderBackgroundVariant>("mesh");
  // Motion that runs longer than five seconds needs a way to stop it.
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <ShaderBackground variant={variant} speed={paused ? 0 : 1} className="rounded-panel-lg shadow-resting">
        <div className="flex flex-col items-start gap-3 px-6 py-10 sm:px-10">
          <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Every clear Friday</p>
          <h3 className="max-w-md text-display font-semibold leading-tight tracking-[-0.02em] text-ink">Open nights at Kestrel Ridge</h3>
          <p className="max-w-md text-body-lg text-ink-muted">Three telescopes, a guide for every group, and hot chocolate in the warm room.</p>
          <div className="flex gap-2">
            <Button>Book a seat</Button>
            <Button variant="secondary">What you&rsquo;ll see</Button>
          </div>
        </div>
      </ShaderBackground>
      <div className="flex items-center justify-center gap-2">
        <SegmentedControl aria-label="Background style" size="sm" options={STYLES} value={variant} onValueChange={(v) => setVariant(v as ShaderBackgroundVariant)} />
        <IconButton size="sm" variant="ghost" aria-label={paused ? "Play the background" : "Pause the background"} onClick={() => setPaused((p) => !p)}>
          {paused ? <Play /> : <Pause />}
        </IconButton>
      </div>
    </div>
  );
}
