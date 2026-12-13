// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/agents/approval-card/messages.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const approvalCardMessages = {
  title: "Approval required",
  approve: "Approve",
  submit: "Submit response",
  requestChanges: "Request changes",
  reject: "Reject",
  dismiss: "Dismiss",
  previousQuestion: "Previous question",
  nextQuestion: "Next question",
  customPlaceholder: "Add another response…",
  questionProgress: "Question {current} of {total}",
  stepCount: "{current}/{total}",
  inputRequired: "Input required",
  submitting: "Submitting",
  approved: "Approved",
  rejected: "Rejected",
  changesRequested: "Changes requested",
  answered: "Response submitted",
};

export type ApprovalCardMessages = typeof approvalCardMessages;
