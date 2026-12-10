import { actionsDemos } from "./actions";
import { aiAgentsDemos } from "./ai-agents";
import { aiChatDemos } from "./ai-chat";
import { blocksDemos } from "./blocks";
import { chartsDemos } from "./charts";
import { choiceDemos } from "./choice";
import { dataDisplayDemos } from "./data-display";
import { effectsDemos } from "./effects";
import { feedbackDemos } from "./feedback";
import { marketingDemos } from "./marketing";
import { navigationDemos } from "./navigation";
import { overlaysDemos } from "./overlays";
import { textEntryDemos } from "./text-entry";
import { CATEGORIES, type CategoryId, type Demo } from "./types";

export { CATEGORIES, type CategoryId, type Demo };

export const ALL_DEMOS: Demo[] = [
  ...actionsDemos,
  ...textEntryDemos,
  ...choiceDemos,
  ...navigationDemos,
  ...overlaysDemos,
  ...feedbackDemos,
  ...dataDisplayDemos,
  ...chartsDemos,
  ...aiChatDemos,
  ...aiAgentsDemos,
  ...marketingDemos,
  ...effectsDemos,
  ...blocksDemos,
];

export const demosIn = (category: CategoryId) => ALL_DEMOS.filter((d) => d.category === category);
