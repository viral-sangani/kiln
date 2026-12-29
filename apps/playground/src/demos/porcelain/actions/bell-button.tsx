"use client";

import { BellButton, Button } from "@kilnui/react/porcelain";
import { useState } from "react";

interface Activity {
  id: number;
  who: string;
  what: string;
  when: string;
  unread: boolean;
}

const ACTIVITY: Activity[] = [
  { id: 1, who: "Ines Duarte", what: "replied to your note on Brown butter gnocchi", when: "2 min ago", unread: true },
  { id: 2, who: "Theo Lindqvist", what: "cooked your Cardamom buns and left 5 stars", when: "1 hr ago", unread: true },
  { id: 3, who: "Kemi Adeyemi", what: "started following you", when: "Yesterday", unread: false },
];

const ARRIVALS = [
  { who: "Hana Sato", what: "saved your Miso aubergine to Weeknights" },
  { who: "Rafael Costa", what: "asked whether the shakshuka freezes" },
  { who: "Amara Nwosu", what: "added a photo to Jollof rice" },
];

export default function BellButtonDemo() {
  const [items, setItems] = useState(ACTIVITY);
  const [arrived, setArrived] = useState(0);
  const unread = items.filter((i) => i.unread).length;

  const arrive = () => {
    const next = ARRIVALS[arrived % ARRIVALS.length];
    setArrived(arrived + 1);
    setItems((list) => [{ id: 100 + arrived, ...next, when: "Just now", unread: true }, ...list].slice(0, 4));
  };
  // No id marks every row as read.
  const markRead = (id?: number) => setItems((list) => list.map((i) => (id === undefined || i.id === id ? { ...i, unread: false } : i)));

  return (
    <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
      <div className="relative z-10 flex w-full items-center justify-between rounded-control bg-panel py-1.5 ps-3 pe-1.5 shadow-resting">
        <span className="text-body font-medium text-ink">Your kitchen</span>
        <BellButton
          count={unread}
          panelWidth={300}
          sideOffset={14}
          alignOffset={6}
          panel={({ close }) => (
            <div className="flex flex-col py-2">
              <div className="flex items-center justify-between gap-3 pb-1 ps-4 pe-2">
                <p className="text-body font-medium text-ink">Notifications</p>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={unread === 0}
                  onClick={() => {
                    markRead();
                    close();
                  }}
                >
                  Mark all as read
                </Button>
              </div>
              <ul className="flex flex-col px-2">
                {items.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => markRead(i.id)}
                      className="flex w-full items-start gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-2 text-start outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${i.unread ? "bg-signal" : ""}`} />
                      <span className="flex min-w-0 flex-col">
                        <span className="text-label text-ink">
                          <span className="font-medium">{i.who}</span> {i.what}
                        </span>
                        <span className="text-caption text-ink-muted">
                          {i.when}
                          {i.unread && <span className="sr-only">, unread</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        />
      </div>
      <Button variant="secondary" size="sm" onClick={arrive}>
        Show a new notification
      </Button>
    </div>
  );
}
