// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/agents/loading-states/messages.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const loadingStatesMessages = {
  thinking: "Thinking…",
  churning: "Churning",
  inProgress: "{label}, in progress",
  reasoning: "Reasoning",
  phraseThinking: "Thinking",
  phraseReading: "Reading the context",
  phraseConnecting: "Connecting the details",
  phraseForming: "Forming a response",
};

export type LoadingStatesMessages = typeof loadingStatesMessages;
