"use client";

import { DownloadButton } from "@kiln/ui/porcelain";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function DownloadButtonDemo() {
  return (
    <div className="flex w-full max-w-xs items-center justify-between gap-4 rounded-panel bg-panel p-4 shadow-resting">
      <div className="min-w-0">
        <p className="text-body font-medium leading-5 text-ink">Weeknight dinners</p>
        <p className="text-caption text-ink-muted">32 recipes · PDF · 18.6 MB</p>
      </div>
      {/* Call `report` with 0 to 1 as the file comes in; the fill follows it. */}
      <DownloadButton
        size="sm"
        label="Download"
        onDownload={async (report) => {
          for (let step = 1; step <= 10; step += 1) {
            await wait(180);
            report(step / 10);
          }
        }}
      />
    </div>
  );
}
