// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/utils.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { clsx, type ClassValue } from "../../shims/clsx"
import { twMerge } from "../../shims/tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
