// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/motion/qr-code.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { QrCode } from "lucide-react";
import { useState } from "react";
import { Button } from "../../motion/button";
import { AnimatedQrCode, type QrCodeVariant } from "../../motion/qr-code";
import { Tabs, TabsList, TabsTrigger } from "../../motion/tabs";

const VARIANTS: { value: QrCodeVariant; label: string }[] = [
  { value: "swarm", label: "Swarm" },
  { value: "ripple", label: "Ripple" },
  { value: "scan", label: "Scan" },
  { value: "smoke", label: "Smoke" },
];

export function QrCodePreview() {
  const [variant, setVariant] = useState<QrCodeVariant>("swarm");
  const [shown, setShown] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Tabs value={variant} onValueChange={(v) => setVariant(v as QrCodeVariant)} variant="pill">
        <TabsList aria-label="Arrival style" wrapperClassName="w-auto">
          {VARIANTS.map((v) => (
            <TabsTrigger key={v.value} value={v.value} className="text-xs">
              {v.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <AnimatedQrCode value="https://beui.dev" shown={shown} variant={variant} />
      <Button size="sm" onClick={() => setShown((s) => !s)} aria-pressed={shown}>
        <QrCode className="size-4" aria-hidden />
        {shown ? "Hide code" : "Show code"}
      </Button>
    </div>
  );
}
