# QR code

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A scannable QR code drawn on a canvas that can build itself piece by piece in one of four styles.

```tsx
import { QrCode } from "@kilnui/react/glass";
```

Search words: QR code, qrcode, barcode, scan to join, invite code, share link.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import {
  Button,
  QrCode,
  SegmentedControl,
  type QrCodeVariant,
  type SegmentedControlOption,
} from "@kilnui/react/glass";
import { useState } from "react";

/* QR code: an invite code that can replay its build in any style. */
const QR_STYLES: SegmentedControlOption[] = [
  { value: "swarm", label: "Swarm" },
  { value: "ripple", label: "Ripple" },
  { value: "scan", label: "Scan" },
  { value: "smoke", label: "Smoke" },
];

export default function QrCodeDemo() {
  const [variant, setVariant] = useState<QrCodeVariant>("swarm");
  const [shown, setShown] = useState(true);
  return (
    <div className="flex flex-col items-center gap-3">
      <QrCode
        value="https://example.com/invite/7Q2K"
        label="QR code to join the Design workspace"
        variant={variant}
        size={176}
        shown={shown}
        onSettled={(done) => {
          if (!done) setShown(true);
        }}
      />
      <SegmentedControl aria-label="Build style" size="sm" options={QR_STYLES} value={variant} onValueChange={(v) => setVariant(v as QrCodeVariant)} />
      <Button size="sm" variant="secondary" onClick={() => setShown(false)}>
        Replay
      </Button>
    </div>
  );
}
```

## API

### QrCode

A QR code drawn on a canvas that can build itself piece by piece: the dots and the three finder eyes fly in, pop in
behind a ring, drop in behind a sweeping bar, or condense out of smoke. One reversible clock runs it, so hiding
plays the build backwards and a change mid-run turns around from where it is.

`QrCode(props: QrCodeProps)`. Defaults: `shown = true`, `variant = "swarm"`, `size = 200`, `paper = "light"`, `className = ""`.

```ts
export interface QrCodeProps extends Omit<ComponentProps<"canvas">, "children" | "ref" | "width" | "height"> {
  /** The text or URL the code encodes, e.g. "https://example.com/invite/7Q2K". */
  value: string;
  /** Whether the code is drawn. Turning it on builds the code piece by piece; turning it off plays the build backwards from wherever it is. Start it false and turn it true to show the build. */
  shown?: boolean;
  /** How it builds: pieces fly in on curved paths ("swarm"), pop in behind a spreading ring ("ripple"), drop in behind a bar sweeping down ("scan"), or condense out of rising smoke ("smoke"). */
  variant?: QrCodeVariant;
  /** Side of the square in px, quiet zone included, e.g. 200. */
  size?: number;
  /** Where swarm pieces fly from and where the ripple starts, e.g. `{ x: 0.5, y: 1 }` for the bottom centre. Scan and smoke ignore it. */
  origin?: QrCodeOrigin;
  /** "light" keeps dark modules on a white tile in both modes, so every camera reads it; "surface" draws ink on the panel and follows the theme (light modules in Dark, which some older scanners miss). */
  paper?: QrCodePaper;
  /** Read by screen readers, e.g. "QR code to join the workspace". Defaults to `labels.qrCode`. */
  label?: string;
  /** Every word the code writes itself, e.g. `{ qrCode: "Code QR pour {value}" }`. */
  labels?: Partial<QrCodeLabels>;
  /** Called when a build or a teardown finishes, with the `shown` value it ended on. */
  onSettled?: (shown: boolean) => void;
  ref?: Ref<HTMLCanvasElement>;
}
```

### Types

```ts
export type QrCodeVariant = "swarm" | "ripple" | "scan" | "smoke";

export type QrCodePaper = "light" | "surface";

export interface QrCodeOrigin {
  /** Horizontal position as a share of the width, 0 at the left edge. */
  x: number;
  /** Vertical position as a share of the height, 0 at the top edge. */
  y: number;
}

/** Every word QrCode writes itself. */
export interface QrCodeLabels {
  /** "QR code for {value}": the image's name when it has no `label`. */
  qrCode: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/qr-code. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/qr-code.tsx`.
