"use client";

import {
  Button,
  QrCode,
  SegmentedControl,
  type QrCodeVariant,
  type SegmentedControlOption,
} from "@kilnui/react/porcelain";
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
