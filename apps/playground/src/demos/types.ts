import type { ReactNode } from "react";

/** The shared category list. Every theme files its components under these, so agents and people find things in
 * the same place whichever theme a project uses. `about` says what belongs in each; the catalog shows it. */
export const CATEGORIES = [
  { id: "actions", label: "Actions", about: "Buttons and other things you press to make something happen." },
  { id: "text-entry", label: "Text entry", about: "Fields people type or drop into: text, numbers, money, codes, tags, phone numbers, search, mentions, rich text, shortcuts, signatures, files." },
  { id: "choice", label: "Choice", about: "Picking from options: checkboxes, radios, selects and multi-selects, switches, segmented controls, sliders, steppers, ratings, colours." },
  { id: "date-time", label: "Date and time", about: "Calendars, date and date-range pickers, and time pickers." },
  { id: "navigation", label: "Navigation", about: "Moving around an app: tabs, breadcrumbs, trees, accordions, pagination." },
  { id: "overlays", label: "Overlays", about: "Layers over the page: dialogs, alert dialogs, drawers, bottom sheets, a command palette, menus, hover cards, popovers, tooltips." },
  { id: "feedback", label: "Feedback", about: "Status and system state: alerts, toasts, badges, progress, skeletons, empty states." },
  { id: "data-display", label: "Data display", about: "Showing data and people: tables and tree tables, filters, JSON, avatars, numbers, code, lists, timelines, media." },
  { id: "charts", label: "Charts", about: "Charts for dashboards and reports: lines, bars, sparklines, donuts, gauges, funnels, heatmaps, treemaps, streamgraphs and more." },
  { id: "ai-chat", label: "AI chat", about: "Pieces of AI chat and generation screens: the prompt box, messages, streaming text, reasoning, citations, a context meter." },
  { id: "ai-agents", label: "AI agents", about: "Pieces of AI agent screens: approvals, tool calls, file diffs, run activity, to-do lists." },
  { id: "marketing", label: "Marketing", about: "Landing page sections and parts: announcement pills, CTAs, signups, stats, testimonials, changelogs." },
  { id: "effects", label: "Effects", about: "Moments of motion: confetti, reveal effects." },
  { id: "blocks", label: "Blocks", about: "Whole page sections built from components: an app shell and sidebar, dashboard panels, sign in and sign up, settings, a planner, a records table, a chat panel, plus the parts to build more." },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

/**
 * One component's (or block's) entry in the playground. Besides the live example, it is the source of the
 * component's catalog entry: `scripts/catalog.mjs` reads the name, summary and keywords from here and turns the
 * render function, with the helpers it uses, into the usage example agents see.
 */
export interface Demo {
  /** The component's file name without extension, e.g. "split-button". Blocks use their block slug. */
  slug: string;
  /** Display name, e.g. "Split button". */
  name: string;
  category: CategoryId;
  /** "ported": from a third-party library (see the theme's sources). "original": written for Kiln. */
  origin: "ported" | "original";
  /** One plain sentence on what it is for. */
  summary: string;
  /** Words someone might search for instead of the name: synonyms, common names in other libraries, use cases. */
  keywords: string[];
  /** How much of the grid row the tile takes. Default "normal" (one column). */
  span?: "normal" | "wide" | "full";
  /** Renders the live example. Keep any state inside a small component so it stays interactive. */
  render: () => ReactNode;
}

/** The descriptor each theme ships as `@kiln/ui/<theme>/theme.json` (packages/kiln/src/themes/<theme>/theme.json). */
export interface ThemeMeta {
  id: string;
  name: string;
  /** One sentence on the look. */
  summary: string;
  bestFor: string[];
  look: Record<string, string>;
  modes: string[];
  /** An export of the theme's components entry that a project renders once around the app, when its look needs one. */
  wrapper?: string;
  /** Tokens meant to be turned per project, such as the accent hue. */
  dials: { token: string; default: string; about: string }[];
  /** How to style your own markup so it matches the theme: which utilities to use for pages, cards, text, colour and motion. */
  guidance: string[];
  /** Libraries the theme's components come from, with their licenses. */
  sources: { name: string; url: string; license: string; copyright: string; commit?: string; usedFor: string }[];
  originals?: string;
}

/** A theme as the playground shows it: its descriptor, a demo per component and block, and its stylesheet. */
export interface ThemeDemos {
  /** The theme's id, as in `@kiln/ui/<id>` and `packages/kiln/src/themes/<id>`. */
  id: string;
  meta: ThemeMeta;
  demos: Demo[];
  /** Loads the playground's Tailwind entry for this theme (Tailwind, the theme's styles.css, the page styles). */
  stylesheet: () => Promise<unknown>;
}
