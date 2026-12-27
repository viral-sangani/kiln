import {
  Bot,
  CalendarDays,
  ChartLine,
  Compass,
  Layers,
  LayoutTemplate,
  Megaphone,
  MessageSquare,
  MousePointerClick,
  Sparkles,
  Table2,
  TextCursorInput,
  ToggleRight,
  BellRing,
  type LucideIcon,
} from "lucide-react";
import { CATEGORIES, THEMES, type CategoryId, type Demo, type ThemeDemos } from "../demos";

/** A glyph for each shared category, in the side navigation and on the overview. */
export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  actions: MousePointerClick,
  "text-entry": TextCursorInput,
  choice: ToggleRight,
  "date-time": CalendarDays,
  navigation: Compass,
  overlays: Layers,
  feedback: BellRing,
  "data-display": Table2,
  charts: ChartLine,
  "ai-chat": MessageSquare,
  "ai-agents": Bot,
  marketing: Megaphone,
  effects: Sparkles,
  blocks: LayoutTemplate,
};

/**
 * The demo each category shows on its overview card, and how far it is shrunk. A cover is laid out wider than the card
 * by 1/scale and then scaled down, so it keeps its desktop layout. Any slug a theme lacks falls back to the category's
 * first demo. Covers stay closed and still: no demo that listens for page-wide keys (⌘K, F8) or opens a layer.
 */
const COVERS: Record<CategoryId, { slug: string; scale: number }> = {
  actions: { slug: "button", scale: 0.62 },
  "text-entry": { slug: "otp-input", scale: 0.78 },
  choice: { slug: "segmented-control", scale: 0.78 },
  "date-time": { slug: "calendar", scale: 0.52 },
  navigation: { slug: "tabs", scale: 0.62 },
  overlays: { slug: "tooltip", scale: 0.8 },
  feedback: { slug: "alert-banner", scale: 0.55 },
  "data-display": { slug: "leaderboard", scale: 0.5 },
  charts: { slug: "line-chart", scale: 0.48 },
  "ai-chat": { slug: "prompt-input", scale: 0.52 },
  "ai-agents": { slug: "tool-call", scale: 0.52 },
  marketing: { slug: "stats-band", scale: 0.45 },
  effects: { slug: "content-resolve", scale: 0.55 },
  blocks: { slug: "sales-kpi-row", scale: 0.4 },
};

export function coverOf(theme: ThemeDemos, category: CategoryId): { demo: Demo; scale: number } | null {
  const demos = demosIn(theme, category);
  const wanted = COVERS[category];
  const demo = demos.find((d) => d.slug === wanted.slug) ?? demos[0];
  return demo ? { demo, scale: demo.slug === wanted.slug ? wanted.scale : 0.6 } : null;
}

export const demosIn = (theme: ThemeDemos, category: CategoryId) => theme.demos.filter((d) => d.category === category);

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;

/** The items before and after one in a list, for previous and next links. */
export function neighbours<T>(list: readonly T[], index: number): { previous?: T; next?: T } {
  return { previous: index > 0 ? list[index - 1] : undefined, next: index >= 0 && index < list.length - 1 ? list[index + 1] : undefined };
}

/** "1 component", "16 components"; blocks are counted as blocks. */
export function countLabel(category: CategoryId, count: number) {
  const noun = category === "blocks" ? "block" : "component";
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** Kiln's public repository. */
export const REPO = "https://github.com/viral-sangani/kiln";

/**
 * A component's or block's source file on GitHub. A theme that wears Porcelain's components (the very same demos) has
 * only a one-line re-export of its own, so this points at Porcelain's file, as the catalog does.
 */
export function sourceUrl(theme: ThemeDemos, demo: Demo): string {
  const base = THEMES[0]!;
  const owner = theme.id !== base.id && base.demos.includes(demo) ? base.id : theme.id;
  const path = demo.category === "blocks" ? `blocks/${demo.slug}.tsx` : `components/${demo.category}/${demo.slug}.tsx`;
  return `${REPO}/blob/main/packages/kiln/src/themes/${owner}/${path}`;
}
