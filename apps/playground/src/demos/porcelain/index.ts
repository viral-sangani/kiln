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
// One file per family of the second Arc, beUI and Panelo port; each demo still names its category.
import { buttonsDemos } from "./buttons";
import { microActionsDemos } from "./micro-actions";
import { socialDemos } from "./social";
import { textEffectsDemos } from "./text-effects";
import { slidersDemos } from "./sliders";
import { formsDemos } from "./forms";
import { containersDemos } from "./containers";
import { mediaDemos } from "./media";
import { gesturesDemos } from "./gestures";
import { guidanceDemos } from "./guidance";
import { sidebarsDataDemos } from "./sidebars-data";
import { chartsFlowDemos } from "./charts-flow";
import { chartsCardsDemos } from "./charts-cards";
import { crmPagesDemos } from "./crm-pages";
import { workPagesDemos } from "./work-pages";
import { statsPagesDemos } from "./stats-pages";
import { siteBlocksDemos } from "./site-blocks";
import { contentBlocksDemos } from "./content-blocks";
import { authStatesDemos } from "./auth-states";
import { analyticsDashboardDemos } from "./analytics-dashboard";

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
  ...buttonsDemos,
  ...microActionsDemos,
  ...socialDemos,
  ...textEffectsDemos,
  ...slidersDemos,
  ...formsDemos,
  ...containersDemos,
  ...mediaDemos,
  ...gesturesDemos,
  ...guidanceDemos,
  ...sidebarsDataDemos,
  ...chartsFlowDemos,
  ...chartsCardsDemos,
  ...crmPagesDemos,
  ...workPagesDemos,
  ...statsPagesDemos,
  ...siteBlocksDemos,
  ...contentBlocksDemos,
  ...authStatesDemos,
  ...analyticsDashboardDemos,
];
