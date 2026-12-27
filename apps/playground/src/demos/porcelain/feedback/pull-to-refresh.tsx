"use client";

import { useState } from "react";
import { Avatar } from "@kiln/ui/porcelain";
import { PullToRefresh } from "@kiln/ui/porcelain";

/* Pull to refresh: the bakery's order feed on a phone. Pull down from the top, or use the Refresh button. */
const FEED = [
  { id: "f1", who: "Ruth Abbott", what: "ordered two dark rye for Saturday", when: "2 min ago" },
  { id: "f2", who: "Owen Pritchard", what: "paused his weekly loaf", when: "18 min ago" },
  { id: "f3", who: "The Corner Café", what: "added twelve sourdough for Monday", when: "1 h ago" },
  { id: "f4", who: "Priya Sharma", what: "asked about the spelt loaf", when: "3 h ago" },
  { id: "f5", who: "Frank Elliott", what: "left a phone order: one white, well done", when: "Yesterday" },
];

const INCOMING = [
  { who: "Aisha Khan", what: "ordered a birthday cake for Friday" },
  { who: "Joe Marsh", what: "paid for six cinnamon knots" },
  { who: "Miriam Tate", what: "added a dark rye to her order" },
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
    <PullToRefresh onRefresh={refresh} aria-label="Latest orders" className="h-80 w-full max-w-sm rounded-panel shadow-resting">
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
