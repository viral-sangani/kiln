"use client";

import { BellButton, Button } from "@kiln/ui/porcelain";
import { useState } from "react";

interface Activity {
  id: number;
  who: string;
  what: string;
  when: string;
  unread: boolean;
}

const ACTIVITY: Activity[] = [
  { id: 1, who: "Dana Whitfield", what: "approved invoice INV-2041", when: "2 min ago", unread: true },
  { id: 2, who: "Marco Ruiz", what: "commented on the Q3 budget", when: "1 hr ago", unread: true },
  { id: 3, who: "Priya Raman", what: "added you to Harbor & Pine", when: "Yesterday", unread: false },
];

const ARRIVALS = [
  { who: "Lena Okafor", what: "paid invoice INV-2038 ($860.00)" },
  { who: "Tomás Berg", what: "mentioned you in Launch checklist" },
  { who: "Maya Ortiz", what: "shared Brand refresh v2 with you" },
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
      <div className="flex w-full items-center justify-between rounded-control bg-panel py-1.5 pl-3 pr-1.5 shadow-resting">
        <span className="text-body font-medium text-ink">Larkspur Studio</span>
        <BellButton
          count={unread}
          panelWidth={320}
          panel={({ close }) => (
            <div className="flex flex-col py-2">
              <div className="flex items-center justify-between gap-3 pb-1 pl-4 pr-2">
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
              <ul className="flex flex-col px-1.5">
                {items.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => markRead(i.id)}
                      className="flex w-full items-start gap-2.5 rounded-control-sm px-2.5 py-2 text-left outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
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
        Simulate a new notification
      </Button>
    </div>
  );
}
