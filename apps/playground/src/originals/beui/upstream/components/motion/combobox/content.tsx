// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/combobox/content.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import type { ReactNode } from "react";
import { useComboboxContext } from "./context";
import { ListboxPanel, type ListboxPanelPlacement } from "./listbox-panel";

export interface ComboboxContentProps extends ListboxPanelPlacement {
  children: ReactNode;
}

export function ComboboxContent({
  children,
  side = "bottom",
  align = "start",
  sideOffset = 6,
  avoidCollisions = true,
  className,
}: ComboboxContentProps) {
  const context = useComboboxContext("ComboboxContent");
  return (
    <ListboxPanel
      name="combobox"
      open={context.open}
      reduce={context.reduce}
      triggerRef={context.triggerRef}
      contentRef={context.contentRef}
      side={side}
      align={align}
      sideOffset={sideOffset}
      avoidCollisions={avoidCollisions}
      className={className}
    >
      {children}
    </ListboxPanel>
  );
}
