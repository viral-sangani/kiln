import type { Demo, ThemeDemos } from "../demos";

/*
 * How the Blocks page groups the blocks. A group names slugs in the order it shows them; a slug the theme lacks is
 * skipped, so a group can name a block that is still being built (the analytics dashboard) and pick it up once its demo
 * lands. "All" is every block in catalog order, so a block in no group is still one press away.
 */

export interface BlockGroup {
  id: string;
  label: string;
  /** The slugs in this group, in order. Empty for "all", which takes every block. */
  slugs: readonly string[];
}

export const BLOCK_GROUPS: readonly BlockGroup[] = [
  {
    id: "featured",
    label: "Featured",
    slugs: ["analytics-dashboard", "app-shell", "social-dashboard", "week-dashboard", "sign-in", "planner-calendar", "records-table", "hero-section"],
  },
  {
    id: "dashboards",
    label: "Dashboards",
    slugs: [
      "analytics-dashboard",
      "social-dashboard",
      "social-overview",
      "week-dashboard",
      "workforce-command",
      "workforce-showcase",
      "dispatch-board",
      "sales-kpi-row",
      "sales-today",
      "customer-summary",
      "profit-and-loss",
      "revenue-card",
      "trends-card",
      "balance-card",
      "prompt-cache",
      "error-budget",
      "build-health",
      "data-tests",
    ],
  },
  { id: "sidebar", label: "Sidebar", slugs: ["app-shell", "workspace-sidebar", "resource-sidebar", "analytics-dashboard"] },
  { id: "login", label: "Login", slugs: ["sign-in", "sign-in-steps", "passkey-login", "painted-login"] },
  { id: "signup", label: "Signup", slugs: ["sign-up", "sign-up-card"] },
  {
    id: "marketing",
    label: "Marketing",
    slugs: ["hero-section", "site-header", "page-header", "cta-section", "contact-section", "faq-section", "plan-comparison", "comparison-table", "blog-grid", "changelog-feed", "site-footer"],
  },
  {
    id: "records",
    label: "Records",
    slugs: ["records-table", "task-table", "company-record", "contact-record", "designer-profile", "approval-with-history"],
  },
  { id: "calendars", label: "Calendars", slugs: ["planner-calendar", "appointment-calendar"] },
  { id: "app", label: "App screens", slugs: ["chat-panel", "appearance-settings", "empty-scenes", "not-found", "parts"] },
  { id: "all", label: "All", slugs: [] },
];

export const DEFAULT_GROUP = "featured";

/** The theme's blocks, in catalog order. */
export const blocksOf = (theme: ThemeDemos): Demo[] => theme.demos.filter((d) => d.category === "blocks");

/** The blocks a group shows, in its order, leaving out any the theme lacks. */
export function blocksInGroup(blocks: readonly Demo[], groupId: string): Demo[] {
  const group = BLOCK_GROUPS.find((g) => g.id === groupId);
  if (!group || group.id === "all") return [...blocks];
  return group.slugs.flatMap((slug) => blocks.find((b) => b.slug === slug) ?? []);
}

/** The groups that have at least one block in this theme. */
export const groupsWithBlocks = (blocks: readonly Demo[]) => BLOCK_GROUPS.filter((g) => blocksInGroup(blocks, g.id).length > 0);

/**
 * The group and block the page opens on, from `?group=` and `?block=` in the address. An unknown or empty group falls
 * back to Featured; a block outside the group moves to the first group that has it (All at worst); no block, or an
 * unknown one, opens the group's first block, so Featured opens on the analytics dashboard once it exists.
 */
export function initialSelection(blocks: readonly Demo[], search: string): { group: string; slug: string | undefined } {
  const params = new URLSearchParams(search);
  const groups = groupsWithBlocks(blocks);
  const asked = params.get("group");
  let group = groups.find((g) => g.id === asked)?.id ?? (groups.some((g) => g.id === DEFAULT_GROUP) ? DEFAULT_GROUP : (groups[0]?.id ?? "all"));
  const wanted = blocks.find((b) => b.slug === params.get("block"));
  if (wanted && !blocksInGroup(blocks, group).includes(wanted)) {
    group = (asked ? undefined : groups.find((g) => blocksInGroup(blocks, g.id).includes(wanted))?.id) ?? "all";
  }
  return { group, slug: (wanted ?? blocksInGroup(blocks, group)[0])?.slug };
}

/**
 * The address with the Blocks page's choice in its query (`?theme=` and anything else stay, as does the hash), so a
 * reload, a shared link or a switch of theme opens the same block.
 */
export function selectionHref(group: string, slug: string | undefined, search: string, hash: string): string {
  const params = new URLSearchParams(search);
  if (group === DEFAULT_GROUP) params.delete("group");
  else params.set("group", group);
  if (slug) params.set("block", slug);
  else params.delete("block");
  const query = params.toString();
  return `${query ? `?${query}` : location.pathname}${hash}`;
}
