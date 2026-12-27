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
import type { CategoryId } from "../demos";

/** A glyph for each shared category, in the search palette. Its own module, so the pages that don't show them don't load the icons. */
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

