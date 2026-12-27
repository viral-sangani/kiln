"use client";

import { ActionButton } from "@kiln/ui/porcelain";
import { ArrowRight } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function ActionButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ActionButton label="Publish post" pendingLabel="Publishing" successLabel="Published" icon={<ArrowRight />} onAction={() => wait(1200)} />
      <ActionButton
        variant="secondary"
        label="Sync calendar"
        pendingLabel="Syncing"
        successLabel="Synced"
        errorLabel="Couldn’t sync"
        effect="cascade"
        onAction={() => wait(1000).then(() => Promise.reject(new Error("Offline")))}
      />
    </div>
  );
}
