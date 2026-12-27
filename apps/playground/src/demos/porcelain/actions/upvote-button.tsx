"use client";

import { UpvoteButton } from "@kilnui/react/porcelain";

const REQUESTS = [
  { id: "r1", name: "A dairy-free gratin", detail: "Asked by 3 readers this week", votes: 412 },
  { id: "r2", name: "Pressure-cooker dal", detail: "Most asked in Weeknights", votes: 287 },
  { id: "r3", name: "Sourdough without a scale", detail: "New", votes: 64 },
];

export default function UpvoteButtonDemo() {
  return (
    <section className="flex w-full max-w-sm flex-col gap-3">
      <h3 className="text-body font-medium text-ink">What should we test next?</h3>
      <ul className="flex flex-col gap-2">
        {REQUESTS.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-panel bg-panel p-3 shadow-resting">
            <div className="min-w-0 flex-1">
              <p className="text-body font-medium leading-5 text-ink">{r.name}</p>
              <p className="truncate text-caption text-ink-muted">{r.detail}</p>
            </div>
            <UpvoteButton count={r.votes} aria-label={`Vote for ${r.name}`} describeCount={(n) => `${n} votes`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
