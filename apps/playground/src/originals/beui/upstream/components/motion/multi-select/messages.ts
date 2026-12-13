// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/motion/multi-select/messages.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import type { useMessages } from "../../../lib/i18n";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const multiSelectMessages = {
  valuePlaceholder: "Select options",
  removeValue: "Remove {label}",
  inputLabel: "Search options",
  inputPlaceholder: "Search…",
  listLabel: "Options",
  empty: "No options found.",
};

export type MultiSelectMessages = typeof multiSelectMessages;

/** The resolved translator the root hands to its parts. */
export type MultiSelectTranslate = ReturnType<
  typeof useMessages<MultiSelectMessages>
>;
