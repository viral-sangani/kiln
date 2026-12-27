"use client";

import { Avatar, Badge, Checkbox, Skeleton, SkeletonLayout, type BadgeTone } from "@kilnui/react/porcelain";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// The bakery's latest orders, once they load.
const ORDERS: { name: string; detail: string; status: string; tone: BadgeTone }[] = [
  { name: "Aisha Khan", detail: "Birthday cake, collect Friday · £28.00", status: "Paid", tone: "success" },
  { name: "Owen Pritchard", detail: "White sourdough, weekly · £4.60", status: "Paid", tone: "success" },
  { name: "Miriam Tate", detail: "Dark rye and six buns · £11.20", status: "Pending", tone: "warning" },
];

export default function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <div className={panel}>
        <div className="flex h-5 items-center justify-between gap-3">
          <p className="text-body font-medium leading-5 text-ink">Latest orders</p>
          {loading ? (
            <Skeleton width={112} height={10} />
          ) : (
            <span className="text-label leading-5 tabular-nums text-ink-muted">3 orders · £43.80</span>
          )}
        </div>
        <div className="mt-1">
          {loading ? (
            <SkeletonLayout layout="list" rows={3} label="Loading latest orders" />
          ) : (
            // Same row box as the list skeleton (40 px face, two lines, a 20 px pill), so the swap doesn't jump.
            <ul className="flex flex-col">
              {ORDERS.map((p, i) => (
                <li key={p.name} className={`flex items-center gap-3 py-3 ${i > 0 ? "border-t border-line/70" : ""}`}>
                  <Avatar name={p.name} size="md" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body leading-5 text-ink">{p.name}</span>
                    <span className="truncate text-caption leading-4 tabular-nums text-ink-muted">{p.detail}</span>
                  </div>
                  <Badge tone={p.tone}>{p.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Checkbox size="sm" label="Show loading state" checked={loading} onCheckedChange={setLoading} />
    </div>
  );
}
