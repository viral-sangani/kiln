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
 * One component's (or block's) entry in the playground: what the pages, the search and the catalog say about it. Its
 * live example is a file of its own, <slug>.tsx beside the list it is in, so a page loads only the examples it shows
 * (see examples.tsx). `scripts/catalog.mjs` reads both: this for the name, summary and keywords, that file, as it is,
 * for the usage example agents see.
 */
export interface Demo {
  /** The component's file name without extension, e.g. "split-button". Blocks use their block slug. */
  slug: string;
  /** Display name, e.g. "Split button". */
  name: string;
  /** The folder the demo is in, which is the component's folder too. */
  category: CategoryId;
  /** "ported": from a third-party library (see the theme's sources). "original": written for Kiln. */
  origin: "ported" | "original";
  /** One plain sentence on what it is for. */
  summary: string;
  /** How much of the grid row the tile takes. Default "normal" (one column). */
  span?: "normal" | "wide" | "full";
}

/** An entry as a category's index.ts lists it. The folder says the category, so the entry doesn't repeat it. */
export type DemoEntry = Omit<Demo, "category"> & {
  /**
   * Words someone might search for instead of the name: synonyms, common names in other libraries, use cases. Pages
   * don't carry them: they load with the search (words.ts).
   */
  keywords: string[];
};

/** What the site shows of the descriptor each theme ships (`@kilnui/react/<theme>/theme.json`). */
export interface ThemeMeta {
  name: string;
  /** One sentence on the look. */
  summary: string;
  /** An export of the theme's components entry that a project renders once around the app, when its look needs one. */
  wrapper?: string;
}

/** A theme as the playground shows it: its descriptor, a demo per component and block, and its look. */
export interface ThemeDemos {
  /** The theme's id, as in `@kilnui/react/<id>` and `packages/kiln/src/themes/<id>`, and in its pages' addresses. */
  id: string;
  meta: ThemeMeta;
  demos: Demo[];
  /** Loads the theme's own look, scoped to its preview stages (gallery/stage.ts). Porcelain has none to load: it is the
   * site's look, always on the page. */
  stylesheet?: () => Promise<unknown>;
}
