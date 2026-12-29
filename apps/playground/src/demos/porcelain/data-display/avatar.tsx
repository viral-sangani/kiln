"use client";

import { Avatar, AvatarGroup, Button, type AvatarGroupPerson, type AvatarStatus } from "@kilnui/react/porcelain";
import { useState } from "react";

const PRESENCE: { status: AvatarStatus; label: string }[] = [
  { status: "online", label: "Online" },
  { status: "away", label: "Away" },
  { status: "busy", label: "Busy" },
  { status: "offline", label: "Offline" },
];

// Who is on shift at the seed swap, and what each of them is doing.
const ON_SHIFT: AvatarGroupPerson[] = [
  { id: "odile", name: "Odile Marchetti", meta: "Running the swap table" },
  { id: "kwame", name: "Kwame Asante", meta: "Sorting donated envelopes" },
  { id: "rosa", name: "Rosa Villanueva", meta: "Germination tests" },
  { id: "teodor", name: "Teodor Nilsson", meta: "Labelling squash" },
  { id: "hina", name: "Hina Qureshi", meta: "On break" },
  { id: "bea", name: "Beatriz Okonkwo-Lindgren", meta: "Greenhouse 2" },
];

/** An invented nursery logo: a seedling in a pot. */
function FernwayLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 13c0-4 2.5-6.5 6-7-0.3 3.6-2.6 6.4-6 7Z" className="fill-positive" />
      <path d="M12 13c0-3-2-5-5-5.5 0.2 3 2 5.2 5 5.5Z" className="fill-positive" fillOpacity={0.7} />
      <path d="M7 14h10l-1.4 6H8.4L7 14Z" className="fill-caution" />
    </svg>
  );
}

export default function AvatarDemo() {
  const [status, setStatus] = useState<AvatarStatus>("online");
  const [others, setOthers] = useState<AvatarGroupPerson[] | null>(null);
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar name="Odile Marchetti" size="xl" status={status} />
        <div className="min-w-0">
          <p className="truncate text-body-lg font-medium leading-6 text-ink">Odile Marchetti</p>
          <p className="truncate text-label leading-5 text-ink-muted">Propagation lead · Greenhouse 2</p>
          <div role="group" aria-label="Set status" className="mt-2 flex flex-wrap gap-1">
            {PRESENCE.map((p) => (
              <Button key={p.status} size="xs" variant={p.status === status ? "secondary" : "ghost"} aria-pressed={p.status === status} onClick={() => setStatus(p.status)}>
                {p.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-1.5 border-t border-line pt-4 @md:gap-3">
        <Avatar name="Kwame Asante" size="xs" />
        <Avatar name="Rosa Villanueva" size="sm" status="away" />
        <Avatar name="Teodor Nilsson" size="md" />
        <Avatar name="Hina Qureshi" size="lg" status="busy" />
        <Avatar size="lg" aria-label="Walk-in visitor" />
        <Avatar name="Fernway Nursery" shape="square" size="md" logo={<FernwayLogo />} />
        <Avatar name="Seed library" shape="square" size="md" />
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-label leading-5 text-ink-muted">On shift at the seed swap</span>
          <AvatarGroup people={ON_SHIFT} max={4} labels={{ people: "{count} volunteers on shift" }} onMoreClick={(hidden) => setOthers((open) => (open ? null : hidden))} />
        </div>
        {others && (
          <ul aria-label="Also on shift" className="flex flex-col gap-1.5 rounded-control bg-inset px-3 py-2.5">
            {others.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 text-label leading-5">
                <span className="min-w-0 truncate text-ink">{p.name}</span>
                <span className="shrink-0 text-ink-muted">{p.meta}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
