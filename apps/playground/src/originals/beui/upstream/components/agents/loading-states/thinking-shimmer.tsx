// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/agents/loading-states/thinking-shimmer.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import type { ReactNode } from "react";
import { TextShimmer } from "../../motion/text-shimmer";
import { useMessages } from "../../../lib/i18n";
import { cn } from "../../../lib/utils";
import { type LoadingStatesMessages, loadingStatesMessages } from "./messages";

export interface ThinkingShimmerProps {
  /** Loading message shown to the user. */
  children?: ReactNode;
  /** Seconds taken for one shimmer pass. */
  duration?: number;
  /** Override any built-in string. */
  labels?: Partial<LoadingStatesMessages>;
  /** Classes merged onto the shimmering text. */
  className?: string;
}

export function ThinkingShimmer({
  children,
  duration = 1.8,
  labels,
  className,
}: ThinkingShimmerProps) {
  const t = useMessages("loadingStates", loadingStatesMessages, labels);

  return (
    <TextShimmer
      as="span"
      duration={duration}
      className={cn("font-medium", className)}
    >
      {children ?? t("thinking")}
    </TextShimmer>
  );
}
