// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/agents/use-tool-result-demo.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useEffect, useState } from "react";
import type { ToolResultStatus } from "../../agents/tool-result";

export function useToolResultDemo(
  steps: number,
  interval = 420,
  finalStatus: Exclude<ToolResultStatus, "running"> = "success",
) {
  const [visible, setVisible] = useState(0);
  const [status, setStatus] = useState<ToolResultStatus>("running");

  useEffect(() => {
    const timers = Array.from({ length: steps }, (_, index) =>
      window.setTimeout(() => setVisible(index + 1), index * interval + 180),
    );
    timers.push(
      window.setTimeout(
        () => setStatus(finalStatus),
        steps * interval + 480,
      ),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [finalStatus, interval, steps]);

  return { visible, status };
}
