/* The same scene as Kiln's avatar demo, built from the UI Stacks original. */
import { Avatar, AvatarGroup, type AvatarStatus } from "../components/data-display/avatar";
import { Button } from "../components/actions/button";
import { useState } from "react";

// ─── Avatar ─────────────────────────────────────────────────────────────────────────────────────
const PRESENCE: { status: AvatarStatus; label: string }[] = [
  { status: "online", label: "Online" },
  { status: "away", label: "Away" },
  { status: "busy", label: "Busy" },
  { status: "offline", label: "Offline" },
];

const SHARED_WITH = ["Mara Okafor", "Tomas Lindqvist", "Priya Raman", "Jonah Weiss", "Aiko Tanaka", "Luis Ferreira", "Nadia Haddad"];

/** An invented workspace logo: two overlapping discs. */
function HaldenLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="9" cy="12" r="6.5" className="fill-select" />
      <circle cx="15" cy="12" r="6.5" className="fill-success" fillOpacity={0.8} />
    </svg>
  );
}

export default function AvatarDemo() {
  const [status, setStatus] = useState<AvatarStatus>("online");
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar name="Mara Okafor" size="xl" status={status} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium leading-6 text-fg">Mara Okafor</p>
          <p className="truncate text-[13px] leading-5 text-fg-muted">Product designer · Lisbon</p>
          <div role="group" aria-label="Set status" className="mt-2 flex flex-wrap gap-1">
            {PRESENCE.map((p) => (
              <Button
                key={p.status}
                size="xs"
                variant={p.status === status ? "secondary" : "ghost"}
                aria-pressed={p.status === status}
                onClick={() => setStatus(p.status)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
        <Avatar name="Jonah Weiss" size="xs" />
        <Avatar name="Aiko Tanaka" size="sm" status="away" />
        <Avatar name="Luis Ferreira" size="md" />
        <Avatar name="Nadia Haddad" size="lg" status="busy" />
        <Avatar size="lg" aria-label="Guest" />
        <Avatar name="Halden Studio" shape="square" size="lg" logo={<HaldenLogo />} />
        <Avatar name="Design team" shape="square" size="lg" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] leading-5 text-fg-muted">Shared with</span>
        <AvatarGroup people={SHARED_WITH.map((name) => ({ name }))} max={4} />
      </div>
    </div>
  );
}
