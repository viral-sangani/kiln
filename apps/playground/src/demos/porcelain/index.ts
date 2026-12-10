import type { Demo } from "../types";
import { actionsDemos } from "./actions";
import { aiAgentsDemos } from "./ai-agents";
import { aiChatDemos } from "./ai-chat";
import { blocksDemos } from "./blocks";
import { chartsDemos } from "./charts";
import { choiceDemos } from "./choice";
import { dateTimeDemos } from "./date-time";
import { dataDisplayDemos } from "./data-display";
import { effectsDemos } from "./effects";
import { feedbackDemos } from "./feedback";
import { marketingDemos } from "./marketing";
import { navigationDemos } from "./navigation";
import { overlaysDemos } from "./overlays";
import { textEntryDemos } from "./text-entry";

/** Every Porcelain component and block, one demo each. */
export const porcelainDemos: Demo[] = [
  ...actionsDemos,
  ...textEntryDemos,
  ...choiceDemos,
  ...dateTimeDemos,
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
