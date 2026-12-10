import type { ReactNode } from "react";

export const CATEGORIES = [
  { id: "actions", label: "Actions" },
  { id: "text-entry", label: "Text entry" },
  { id: "choice", label: "Choice" },
  { id: "navigation", label: "Navigation" },
  { id: "overlays", label: "Overlays" },
  { id: "feedback", label: "Feedback" },
  { id: "data-display", label: "Data display" },
  { id: "charts", label: "Charts" },
  { id: "ai-chat", label: "AI chat" },
  { id: "ai-agents", label: "AI agents" },
  { id: "marketing", label: "Marketing" },
  { id: "effects", label: "Effects" },
  { id: "blocks", label: "Blocks" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export interface Demo {
  /** The component's file name without extension, e.g. "split-button". Blocks use their block slug. */
  slug: string;
  /** Display name, e.g. "Split button". */
  name: string;
  category: CategoryId;
  /** "ported": from the MIT UI Stacks set. "original": written for Kiln. */
  origin: "ported" | "original";
  /** One plain sentence on what it is for. */
  summary: string;
  /** How much of the grid row the tile takes. Default "normal" (one column). */
  span?: "normal" | "wide" | "full";
  /** Renders the live example. Keep any state inside a small component so it stays interactive. */
  render: () => ReactNode;
}
