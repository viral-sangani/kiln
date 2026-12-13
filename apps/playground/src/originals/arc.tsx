/*
 * Arc (https://uiarc.dev, MIT, Copyright (c) 2026 Elia Kuratli) originals for the playground's comparison view.
 *
 * Each preview renders Arc's own free component, vendored at commit 8302b52 into ./arc/vendor (see ./arc/NOTICE.md and
 * ./arc/vendor.mjs), with its CSS modules and Arc's tokens scoped under .arc-scope, in the page's Light or Dark mode.
 * This module is only the list of Kiln slugs: the previews load in four chunks (inputs, overlays, data, blocks) the
 * first time one of them is shown, so other component pages never pay for Arc's code or styles.
 *
 * A Kiln slug is listed only when Arc has the same component or one that does the same job (Kiln's Password input shows
 * Arc's Password field and Password strength; Slider shows Slider, Elastic slider and Range histogram slider; Swipe deck
 * shows Card stack; and so on). A slug whose job Arc has no component for is left out rather than shown with a near
 * miss: Quantity stepper, Attachment upload, Reaction picker, Notification stack, CTA banner, the password Sign in and
 * the three-step Sign up. Arc Pro is never used.
 */
import type { ComponentType } from "react";

type Preview = ComponentType<{ dark: boolean }>;
type Group = () => Promise<{ previews: Record<string, Preview> }>;

const GROUPS: [Group, string[]][] = [
  // actions, text entry, choice, date and time
  [
    () => import("./arc/previews/inputs"),
    [
      "button", "action-button", "action-swap", "button-group", "split-button", "copy-button", "hold-to-confirm",
      "confirm-button", "expanding-button-group", "floating-button-group", "theme-toggle", "billing-toggle", "input",
      "textarea", "password-input", "search-input", "otp-input", "phone-input", "currency-input", "number-input", "chip-input", "mention-input", "rich-text-editor", "inline-edit", "scrub-input",
      "shortcut-recorder", "kbd", "signature-pad", "file-dropzone", "checkbox", "switch",
      "radio-group", "select", "combobox", "multi-select", "morph-select", "segmented-control", "toggle-group",
      "filter-chips", "slider", "step-slider", "ruler-slider", "rating", "color-picker", "calendar", "date-picker",
      "date-range-picker", "time-picker",
    ],
  ],
  // overlays, feedback, navigation
  [
    () => import("./arc/previews/overlays"),
    [
      "dialog", "drawer", "bottom-sheet", "popover", "tooltip", "hover-card", "dropdown-menu", "context-menu",
      "command-palette", "cookie-consent", "user-menu", "notification-center", "alert-banner", "badge", "toast", "progress", "skeleton", "empty-state", "usage-meter", "onboarding-checklist", "reactions",
      "announcement-bar", "tabs", "accordion", "breadcrumbs", "pagination", "stepper", "tree-view",
    ],
  ],
  // data display, charts, text effects, chat
  [
    () => import("./arc/previews/data"),
    [
      "avatar", "avatar-stack", "card", "expandable-card", "expandable-text", "code-block", "json-viewer", "data-table",
      "tree-table", "filter-toolbar", "expanding-search", "scroll-area", "resizable-panels", "timeline", "sortable-list",
      "swipe-actions", "swipe-deck", "carousel", "image-compare", "icon-morph", "countdown", "comment-thread",
      "message-list", "prompt-input", "text-morph", "text-reveal", "text-shimmer", "scroll-reveal", "slot-text",
      "rolling-number", "line-chart", "bar-chart", "sparkline", "donut-chart", "gauge", "stat-card", "activity-heatmap",
      "brush-chart", "ridgeline", "slope-chart", "streamgraph", "treemap", "waffle-chart",
    ],
  ],
  // page blocks
  [
    () => import("./arc/previews/blocks"),
    [
      "blog-grid", "changelog-feed", "comparison-table", "contact-section", "cta-section", "empty-scenes",
      "faq-section", "hero-section", "marquee", "newsletter-signup", "page-header", "plan-comparison",
      "sign-in-steps", "passkey-login", "sign-up-card", "site-footer", "site-header", "stats-band",
    ],
  ],
];

/** Kiln slug to a lazy entry that loads its group and picks the preview. */
export const previews: Record<string, { load: () => Promise<Preview> }> = Object.fromEntries(
  GROUPS.flatMap(([group, slugs]) =>
    slugs.map((slug) => [
      slug,
      {
        load: async () => {
          const preview = (await group()).previews[slug];
          if (!preview) throw new Error(`Arc has no preview for "${slug}"`);
          return preview;
        },
      },
    ]),
  ),
);
