import { Badge, TiltCard } from "@kiln/ui/porcelain";
import { Sparkles } from "lucide-react";

/* Tilt card: an event pass that leans toward the pointer. */
export default function TiltCardDemo() {
  return (
    <TiltCard className="w-full max-w-xs p-5">
      <div className="flex items-center justify-between">
        <Badge tone="accent">Speaker</Badge>
        <Sparkles aria-hidden className="size-5 text-ai" />
      </div>
      <p className="mt-6 text-caption uppercase tracking-wide text-ink-muted">Field Notes Summit · Lisbon</p>
      <p className="mt-1 text-title font-medium text-ink">Ana Ribeiro</p>
      <p className="text-body text-ink-muted">Pass 0427 · Hall B</p>
    </TiltCard>
  );
}
