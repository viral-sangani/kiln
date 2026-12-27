"use client";

import {
  Badge,
  Button,
  SegmentedControl,
  ShaderBackground,
  type SegmentedControlOption,
  type ShaderBackgroundVariant,
} from "@kiln/ui/porcelain";
import { useState } from "react";

/* Shader background: a hero band over a slow token-coloured shader. */
const SHADER_STYLES: SegmentedControlOption[] = [
  { value: "mesh", label: "Mesh" },
  { value: "waves", label: "Waves" },
  { value: "dots", label: "Dots" },
];

export default function ShaderBackgroundDemo() {
  const [variant, setVariant] = useState<ShaderBackgroundVariant>("mesh");
  return (
    <div className="flex w-full flex-col gap-3">
      <ShaderBackground variant={variant} className="rounded-panel-lg shadow-resting">
        <div className="flex flex-col items-start gap-3 px-6 py-10 sm:px-10">
          <Badge tone="accent">New in 3.8</Badge>
          <h3 className="max-w-md text-display font-semibold leading-tight tracking-[-0.02em] text-ink">Ship every release with confidence</h3>
          <p className="max-w-md text-body-lg text-ink-muted">Preview builds, staged rollouts and one-click rollback, in one place.</p>
          <div className="flex gap-2">
            <Button>Start free</Button>
            <Button variant="secondary">See pricing</Button>
          </div>
        </div>
      </ShaderBackground>
      <SegmentedControl aria-label="Background style" size="sm" className="self-center" options={SHADER_STYLES} value={variant} onValueChange={(v) => setVariant(v as ShaderBackgroundVariant)} />
    </div>
  );
}
