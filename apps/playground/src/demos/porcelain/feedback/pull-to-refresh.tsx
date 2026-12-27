"use client";

import { useState } from "react";
import { Avatar } from "@kiln/ui/porcelain";
import { PullToRefresh } from "@kiln/ui/porcelain";

/* Pull to refresh: a feed in a fixed-height scroller. Pull down from the top, or use the Refresh button. */
const FEED = [
  { id: "f1", who: "Maya Chen", what: "published Release notes 4.2", when: "2 min ago" },
  { id: "f2", who: "Tom Alvarez", what: "commented on Pricing page copy", when: "18 min ago" },
  { id: "f3", who: "Sara Kim", what: "closed 6 issues in Mobile", when: "1 h ago" },
  { id: "f4", who: "Dev Patel", what: "invited 2 people to Design", when: "3 h ago" },
  { id: "f5", who: "Noor Haddad", what: "uploaded Brand kit v3", when: "Yesterday" },
];

const INCOMING = [
  { who: "Ines Duarte", what: "merged Faster image uploads" },
  { who: "Leo Brandt", what: "started a poll in General" },
  { who: "Hana Sato", what: "shared Q1 roadmap" },
];

export default function PullToRefreshDemo() {
  const [items, setItems] = useState(FEED);
  const [fetched, setFetched] = useState(0);

  const refresh = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const next = INCOMING[fetched % INCOMING.length]!;
    setItems((list) => [{ id: `new-${fetched}`, ...next, when: "Just now" }, ...list]);
    setFetched((n) => n + 1);
  };

  return (
    <PullToRefresh onRefresh={refresh} aria-label="Team activity" className="h-80 w-full max-w-sm rounded-panel shadow-resting">
      <ul className="divide-y divide-line-soft">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar name={item.who} size="sm" />
            <p className="min-w-0 flex-1 text-body text-ink">
              <span className="font-medium">{item.who}</span> <span className="text-ink-muted">{item.what}</span>
            </p>
            <span className="shrink-0 text-caption text-ink-faint">{item.when}</span>
          </li>
        ))}
      </ul>
    </PullToRefresh>
  );
}
