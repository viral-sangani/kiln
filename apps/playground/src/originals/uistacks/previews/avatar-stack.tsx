/* The same scene as Kiln's avatar-stack demo, built from the UI Stacks original. */
import { AvatarStack, type AvatarStackPerson } from "../components/data-display/avatar-stack";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-[20px] bg-surface p-4 shadow-[var(--shadow-card)]";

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
          <p className="truncate text-[14px] font-medium leading-5 text-fg">Q4 pricing review</p>
          <p className="text-[12px] leading-4 text-fg-muted">Edited 2 min ago</p>
        </div>
        <AvatarStack
          people={IN_DOCUMENT}
          aria-label={`${IN_DOCUMENT.length} people in this document`}
          onPersonClick={(person) => setFollowing((now) => (now?.id === person.id ? null : person))}
          onMoreClick={(hidden) => setOthers((open) => (open ? null : hidden))}
        />
      </div>
      {others && (
        <ul aria-label="Also in this document" className="mt-3 flex flex-col gap-1.5 rounded-[14px] bg-subtle px-3 py-2.5">
          {others.map((p) => (
            <li key={p.id ?? p.name} className="flex items-center justify-between gap-3 text-[13px] leading-5">
              <span className="truncate text-fg">{p.name}</span>
              <span className="shrink-0 text-fg-muted">{p.meta}</span>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-3 rounded-[14px] bg-subtle px-3 py-2 text-[13px] leading-5 text-fg-muted">
        {following ? (
          <>
            Following <span className="font-medium text-fg">{following.name}</span>. Select the same face again to stop.
          </>
        ) : (
          "Select a face to follow that person around the document."
        )}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
        <span className="text-[13px] leading-5 text-fg-muted">Reviewers</span>
        <AvatarStack people={REVIEWERS} size={24} aria-label="3 reviewers" />
      </div>
    </div>
  );
}
