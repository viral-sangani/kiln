"use client";

import { Avatar, Badge, Checkbox, Skeleton, SkeletonLayout, type BadgeTone } from "@kiln/ui/porcelain";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Skeleton ───────────────────────────────────────────────────────────────────────────────────
const PAYMENTS: { name: string; detail: string; status: string; tone: BadgeTone }[] = [
  { name: "Mara Okafor", detail: "INV-2041 · $1,250.00", status: "Paid", tone: "success" },
  { name: "Tomas Lindqvist", detail: "INV-2039 · $480.00", status: "Paid", tone: "success" },
  { name: "Priya Raman", detail: "INV-2036 · $2,175.50", status: "Pending", tone: "warning" },
];

export default function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <div className={panel}>
        <div className="flex h-5 items-center justify-between gap-3">
          <p className="text-body font-medium leading-5 text-ink">Recent payments</p>
          {loading ? (
            <Skeleton width={112} height={10} />
          ) : (
            <span className="text-label leading-5 tabular-nums text-ink-muted">3 payments · $3,905.50</span>
          )}
        </div>
        <div className="mt-1">
          {loading ? (
            <SkeletonLayout layout="list" rows={3} label="Loading recent payments" />
          ) : (
            // Same row box as the list skeleton (40 px face, two lines, a 20 px pill), so the swap doesn't jump.
            <ul className="flex flex-col">
              {PAYMENTS.map((p, i) => (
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
