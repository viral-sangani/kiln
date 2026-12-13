// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/motion/collapsible.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
} from "../../motion/collapsible";

export function CollapsiblePreview() {
  return (
    <Collapsible className="max-w-sm rounded-3xl border border-border bg-background p-2">
      <CollapsibleTrigger>
        More details
        <CollapsibleIndicator />
      </CollapsibleTrigger>
      <CollapsibleContent contentClassName="px-3 pb-3 pt-1 text-sm leading-6 text-muted-foreground">
        <p>Keep extra information tucked away until you need it.</p>
      </CollapsibleContent>
    </Collapsible>
  );
}
