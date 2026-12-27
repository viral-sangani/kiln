"use client";

import { Avatar, FollowButton } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Follow button ──────────────────────────────────────────────────────────────────────────────
const PEOPLE = [
  { id: "p1", name: "Maya Okafor", role: "Design lead at Fernway" },
  { id: "p2", name: "Tomás Reyes", role: "Writes about pricing" },
];

export default function FollowButtonDemo() {
  const [following, setFollowing] = useState<Record<string, boolean>>({ p2: true });
  return (
    <ul className="flex w-full max-w-sm flex-col gap-3">
      {PEOPLE.map((person) => (
        <li key={person.id} className="flex items-center gap-3">
          <Avatar name={person.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium leading-5 text-ink">{person.name}</p>
            <p className="truncate text-caption text-ink-muted">{person.role}</p>
          </div>
          <FollowButton
            size="sm"
            aria-label={`Follow ${person.name}`}
            following={following[person.id] ?? false}
            onFollowingChange={(next) => setFollowing((current) => ({ ...current, [person.id]: next }))}
          />
        </li>
      ))}
    </ul>
  );
}
