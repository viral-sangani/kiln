"use client";

import { UpvoteButton } from "@kiln/ui/porcelain";

// ─── Upvote button ──────────────────────────────────────────────────────────────────────────────
const LAUNCHES = [
  { id: "l1", name: "Tidewater", tagline: "Shared inboxes for small support teams", votes: 412 },
  { id: "l2", name: "Quillpad", tagline: "A notes app that drafts your standup", votes: 287 },
];

export default function UpvoteButtonDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {LAUNCHES.map((launch) => (
          <li key={launch.id} className="flex items-center gap-3 rounded-panel bg-panel p-3 shadow-resting">
            <div className="min-w-0 flex-1">
              <p className="text-body font-medium leading-5 text-ink">{launch.name}</p>
              <p className="truncate text-caption text-ink-muted">{launch.tagline}</p>
            </div>
            <UpvoteButton count={launch.votes} aria-label={`Upvote ${launch.name}`} describeCount={(n) => `${n} votes`} />
          </li>
        ))}
      </ul>
      <UpvoteButton orientation="horizontal" count={18} defaultVoted aria-label="Upvote comment" className="self-start" />
    </div>
  );
}
