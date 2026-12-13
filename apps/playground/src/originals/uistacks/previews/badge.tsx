/* The same scene as Kiln's badge demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: pulsing, loading and status-icon badges. */
import { Badge, type BadgeTone } from "../components/feedback/badge";
import { Button } from "../components/actions/button";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-[20px] bg-surface shadow-[var(--shadow-card)]";

const panel = `${card} p-4`;

// ─── Badge ──────────────────────────────────────────────────────────────────────────────────────
const INVOICES: { client: string; number: string; amount: string; status: string; tone: BadgeTone }[] = [
  { client: "Halden Studio", number: "INV-2041", amount: "$1,250.00", status: "Paid", tone: "success" },
  { client: "Fernhill Bakery", number: "INV-2042", amount: "$480.00", status: "Due in 3 days", tone: "warning" },
  { client: "Quill & Ink Co.", number: "INV-2038", amount: "$2,175.50", status: "Overdue", tone: "danger" },
  { client: "Brightwater Clinic", number: "INV-2043", amount: "$960.00", status: "Draft", tone: "neutral" },
];

type SyncState = "idle" | "syncing" | "synced";

const SYNC: Record<SyncState, { tone: BadgeTone; label: string }> = {
  idle: { tone: "neutral", label: "Synced 2 h ago" },
  syncing: { tone: "accent", label: "Syncing" },
  synced: { tone: "success", label: "Synced just now" },
};

export default function BadgeDemo() {
  const [sync, setSync] = useState<SyncState>("idle");
  useEffect(() => {
    if (sync !== "syncing") return;
    const id = setTimeout(() => setSync("synced"), 1400);
    return () => clearTimeout(id);
  }, [sync]);

  return (
    <div className={panel}>
      <div className="flex items-center gap-2">
        <p className="text-[14px] font-medium leading-5 text-fg">Invoices</p>
        <Badge tone="accent" variant="solid" size="sm">
          2 unpaid
        </Badge>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {INVOICES.map((inv) => (
          <li key={inv.number} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] leading-5 text-fg">{inv.client}</p>
              <p className="text-[12px] leading-4 tabular-nums text-fg-muted">{inv.number}</p>
            </div>
            <span className="text-[14px] leading-5 tabular-nums text-fg">{inv.amount}</span>
            {/* A draft is not a payment state yet, so it gets the quieter outline. */}
            <Badge tone={inv.tone} variant={inv.tone === "neutral" ? "outline" : "soft"} dot={inv.tone !== "neutral"}>
              {inv.status}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-[13px] leading-5 text-fg-muted">Bank feed</span>
          <Badge tone="pro" size="sm">
            Pro
          </Badge>
          <Badge live tone={SYNC[sync].tone} dot={sync === "idle"}>
            {SYNC[sync].label}
          </Badge>
        </div>
        <Button size="xs" variant="secondary" loading={sync === "syncing"} onClick={() => setSync("syncing")}>
          Sync now
        </Button>
      </div>
    </div>
  );
}
