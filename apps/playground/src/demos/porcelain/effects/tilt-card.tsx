import { Badge, TiltCard } from "@kilnui/react/porcelain";
import { Telescope } from "lucide-react";

/* Tilt card: a member's season pass that leans toward the pointer. */
export default function TiltCardDemo() {
  return (
    <TiltCard className="w-full max-w-xs p-5">
      <div className="flex items-center justify-between">
        <Badge tone="accent">Member</Badge>
        <Telescope aria-hidden className="size-5 text-ink-muted" />
      </div>
      <p className="mt-6 text-caption uppercase tracking-wide text-ink-muted">Kestrel Ridge Observatory · 2027 season</p>
      <p className="mt-1 text-title font-medium text-ink">Noor Haddad</p>
      <p className="text-body text-ink-muted">Pass 0217 · every open night</p>
    </TiltCard>
  );
}
