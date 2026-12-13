// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/agents/ai-sidebar/resource-menu-action.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function ResourceMenuAction({
  icon: Icon,
  onSelect,
  children,
}: {
  icon: LucideIcon;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      // The same row shape as every library menu: rounded-lg inside the
      // panel's p-2 (16 − 8), and a foreground tint for hover and focus.
      className="flex h-8 w-full items-center gap-2 rounded-lg px-3 text-left text-xs text-foreground outline-none transition-colors hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">{children}</span>
    </button>
  );
}
