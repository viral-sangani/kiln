import { CATEGORIES, type CategoryId, type Demo, type DemoEntry } from "../types";
import actions from "./actions";
import aiAgents from "./ai-agents";
import aiChat from "./ai-chat";
import blocks from "./blocks";
import charts from "./charts";
import choice from "./choice";
import dataDisplay from "./data-display";
import dateTime from "./date-time";
import effects from "./effects";
import feedback from "./feedback";
import marketing from "./marketing";
import navigation from "./navigation";
import overlays from "./overlays";
import textEntry from "./text-entry";

const LISTS: Record<CategoryId, DemoEntry[]> = {
  actions,
  "text-entry": textEntry,
  choice,
  "date-time": dateTime,
  navigation,
  overlays,
  feedback,
  "data-display": dataDisplay,
  charts,
  "ai-chat": aiChat,
  "ai-agents": aiAgents,
  marketing,
  effects,
  blocks,
};

/** Every Porcelain component and block, one demo each, by category and in the order its page shows them. */
export const porcelainDemos: Demo[] = CATEGORIES.flatMap(({ id }) => LISTS[id].map((entry) => ({ ...entry, category: id })));
