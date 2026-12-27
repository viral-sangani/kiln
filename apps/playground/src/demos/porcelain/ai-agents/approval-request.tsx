"use client";

import { ApprovalRequest, Button, type ApprovalRequestProps, type ApprovalStatus } from "@kilnui/react/porcelain";
import { GitPullRequest, RotateCcw } from "lucide-react";
import { useState } from "react";

/* A coding agent working on a library catalogue asks before it acts. Pick a low or a high risk request, answer it on
   the card, then ask again to see it arrive fresh. */
type RequestKind = "pull" | "migration";

const REQUESTS: Record<RequestKind, Omit<ApprovalRequestProps, "status" | "defaultStatus" | "onApprove" | "onDeny" | "onStatusChange">> = {
  pull: {
    overline: "Coding agent · shelfmark/catalogue",
    title: "Open a pull request for the holds fix",
    description: "Pushes the branch fix/holds-any-branch and opens a draft pull request that closes #1184 and #1201.",
    risk: "low",
    expiry: "Expires in 9 min",
    icon: <GitPullRequest size={20} strokeWidth={1.5} />,
    details: [
      { label: "Tool", value: "github.create_pull_request", mono: true },
      { label: "Branch", value: "fix/holds-any-branch", mono: true },
      { label: "Changes", value: "3 files, +41 −12" },
    ],
  },
  migration: {
    overline: "Coding agent · Production",
    title: "Run migration 0087 on the live catalogue",
    description: "Re-queues 1,312 holds that were skipped since October so the next returned copy fills them, oldest first.",
    warning: "Patrons get a notice for every hold that is filled. It can't be called back.",
    risk: "high",
    expiry: "Expires in 4 min",
    details: [
      { label: "Tool", value: "db.migrate", mono: true },
      { label: "Database", value: "catalogue-prod (read replica paused)" },
      { label: "Rows", value: "1,312 holds" },
    ],
  },
};

export default function ApprovalRequestDemo() {
  const [kind, setKind] = useState<RequestKind>("pull");
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  // A new round remounts the card, so it arrives again with its entrance.
  const [round, setRound] = useState(0);
  const ask = (next: RequestKind) => {
    setKind(next);
    setStatus("pending");
    setRound((r) => r + 1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ApprovalRequest key={`${kind}-${round}`} {...REQUESTS[kind]} status={status} onStatusChange={setStatus} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant={kind === "pull" ? "secondary" : "ghost"} aria-pressed={kind === "pull"} onClick={() => ask("pull")}>
          Low risk request
        </Button>
        <Button size="sm" variant={kind === "migration" ? "secondary" : "ghost"} aria-pressed={kind === "migration"} onClick={() => ask("migration")}>
          High risk request
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} disabled={status === "pending"} onClick={() => ask(kind)}>
          Ask again
        </Button>
      </div>
    </div>
  );
}
