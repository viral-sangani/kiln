"use client";

import { DownloadButton } from "@kiln/ui/porcelain";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Download button ────────────────────────────────────────────────────────────────────────────
export default function DownloadButtonDemo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-body leading-5 text-ink-muted">Q3 statements · 4.2 MB</p>
      {/* Call `report` with 0 to 1 as the file comes in; the fill follows it. */}
      <DownloadButton
        label="Download PDF"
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
