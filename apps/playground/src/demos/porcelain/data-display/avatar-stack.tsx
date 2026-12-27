"use client";

import { AvatarStack, type AvatarStackPerson } from "@kiln/ui/porcelain";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Avatar stack ───────────────────────────────────────────────────────────────────────────────
const IN_DOCUMENT: AvatarStackPerson[] = [
  { id: "mara", name: "Mara Okafor", meta: "Editing" },
  { id: "tomas", name: "Tomas Lindqvist", meta: "Viewing" },
  { id: "priya", name: "Priya Raman", meta: "Commenting" },
  { id: "jonah", name: "Jonah Weiss", meta: "Viewing" },
  { id: "aiko", name: "Aiko Tanaka", meta: "Viewing" },
  { id: "luis", name: "Luis Ferreira", meta: "Idle for 4 min" },
  { id: "nadia", name: "Nadia Haddad", meta: "Owner" },
];

const REVIEWERS: AvatarStackPerson[] = [{ name: "Priya Raman" }, { name: "Elif Demir" }, { name: "Jonah Weiss" }];

export default function AvatarStackDemo() {
  const [following, setFollowing] = useState<AvatarStackPerson | null>(null);
  const [others, setOthers] = useState<AvatarStackPerson[] | null>(null);
  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-body font-medium leading-5 text-ink">Q4 pricing review</p>
          <p className="text-caption leading-4 text-ink-muted">Edited 2 min ago</p>
        </div>
        <AvatarStack
          people={IN_DOCUMENT}
          aria-label={`${IN_DOCUMENT.length} people in this document`}
          onPersonClick={(person) => setFollowing((now) => (now?.id === person.id ? null : person))}
          onMoreClick={(hidden) => setOthers((open) => (open ? null : hidden))}
        />
      </div>
      {others && (
        <ul aria-label="Also in this document" className="mt-3 flex flex-col gap-1.5 rounded-control bg-inset px-3 py-2.5">
          {others.map((p) => (
            <li key={p.id ?? p.name} className="flex items-center justify-between gap-3 text-label leading-5">
              <span className="truncate text-ink">{p.name}</span>
              <span className="shrink-0 text-ink-muted">{p.meta}</span>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-3 rounded-control bg-inset px-3 py-2 text-label leading-5 text-ink-muted">
        {following ? (
          <>
            Following <span className="font-medium text-ink">{following.name}</span>. Select the same face again to stop.
          </>
        ) : (
          "Select a face to follow that person around the document."
        )}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Reviewers</span>
        <AvatarStack people={REVIEWERS} size={24} aria-label="3 reviewers" />
      </div>
    </div>
  );
}
