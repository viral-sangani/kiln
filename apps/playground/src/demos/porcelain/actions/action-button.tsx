"use client";

import { ActionButton } from "@kilnui/react/porcelain";
import { BookmarkPlus, Link2 } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function ActionButtonDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <div className="min-w-0">
          <p className="text-body font-medium text-ink">Charred leeks with romesco</p>
          <p className="text-caption text-ink-muted">Saves to Sunday lunches</p>
        </div>
        <ActionButton size="sm" label="Save" pendingLabel="Saving" successLabel="Saved" icon={<BookmarkPlus />} onAction={() => wait(1000)} />
      </div>
      {/* A rejected promise shows the error label, then the button is ready to try again. */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <div className="min-w-0 max-w-full flex-[1_0_12rem]">
          <p className="wrap-anywhere font-mono text-caption text-ink">bakery.example/rye-sourdough</p>
          <p className="text-caption text-ink-muted">This site blocks importing</p>
        </div>
        <ActionButton
          size="sm"
          variant="secondary"
          label="Import"
          pendingLabel="Importing"
          successLabel="Imported"
          errorLabel="Couldn’t import"
          icon={<Link2 />}
          effect="cascade"
          onAction={() => wait(1100).then(() => Promise.reject(new Error("Blocked by the site")))}
        />
      </div>
    </div>
  );
}
