# Download button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A download button that fills with real progress and its percentage, then settles on Downloaded.

```tsx
import { DownloadButton } from "@kilnui/react/glass";
```

Search words: progress button, file download, export button, loading button, percentage, save file.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { DownloadButton } from "@kilnui/react/glass";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function DownloadButtonDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col items-start gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div className="min-w-0">
        <p className="text-body font-medium leading-5 text-ink">Weeknight dinners</p>
        <p className="text-caption text-ink-muted">32 recipes · PDF · 18.6 MB</p>
      </div>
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
```

## API

### DownloadButton

A download where the whole button is the progress bar. Colour sweeps across the pill with a bright leading edge and
drifting stripes, and the label turns light exactly where the fill has reached. Done, the pill folds into a round
badge where a check pops in, then opens back into the button as the colour drains away.

`DownloadButton(props: DownloadButtonProps)`. Defaults: `label = "Download"`, `downloadingLabel = "Downloading"`, `downloadedLabel = "Downloaded"`, `progressLabel = "Download progress"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface DownloadButtonProps extends NativeButton {
  /**
   * Runs the download. Call `report` with progress from 0 to 1 to move the fill, and return a promise that settles when
   * it is done, e.g. `(report) => fetchWithProgress(url, report)`. If it rejects, the button is ready again at once.
   * Without it the fill runs on its own, as a demo.
   */
  onDownload?: (report: (progress: number) => void) => unknown;
  /** The word before downloading, e.g. "Download report". */
  label?: string;
  /** The word while it works, before the percentage, e.g. "Exporting". */
  downloadingLabel?: string;
  /** The button's name once done, also announced, e.g. "Report downloaded". */
  downloadedLabel?: string;
  /** Names the progress bar for screen readers, e.g. "Report download progress". */
  progressLabel?: string;
  /** 32, 36 or 40 px tall; done, the pill folds into a circle of that size. */
  size?: DownloadButtonSize;
  /** The pill's width in px, wide enough for the longest label and the percentage, e.g. 220. Default: 176, 184 or 192 by size. */
  width?: number;
}
```

### Types

```ts
export type DownloadButtonSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/download-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/download-button.tsx`.
