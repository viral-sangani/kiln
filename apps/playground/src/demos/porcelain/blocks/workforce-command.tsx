import {
  WorkforceCommand,
  type WorkforceCommandGroup,
  type WorkforceCommandItem,
} from "@kiln/ui/porcelain/blocks";
import { ChartNoAxesColumn, FileText, Inbox, LifeBuoy, MessagesSquare, Scale } from "lucide-react";

const WC_GROUPS: WorkforceCommandGroup[] = [
  {
    id: "agents",
    label: "Agents",
    items: [
      { id: "iris", label: "Iris · Support", description: "Hand the support queue to Iris", icon: <LifeBuoy />, agent: "Iris" },
      { id: "otto", label: "Otto · Finance analyst", description: "Ask for this month's spending report", icon: <ChartNoAxesColumn />, agent: "Otto" },
      { id: "juno", label: "Juno · Legal reviewer", description: "Check a contract against our standard terms", icon: <Scale />, agent: "Juno" },
    ],
  },
  {
    id: "actions",
    label: "Actions",
    items: [
      { id: "triage", label: "Triage new support tickets", description: "14 tickets waiting in the queue", icon: <Inbox />, agent: "Iris" },
      { id: "notes", label: "Draft this week's release notes", description: "From the 23 merged pull requests", icon: <FileText />, agent: "Otto" },
      { id: "feedback", label: "Summarise customer feedback", description: "Across 52 recent conversations", icon: <MessagesSquare />, agent: "Iris" },
    ],
  },
];

/** Stands in for your agent API: the hand-off takes a moment. */
const wcHandOff = (_item: WorkforceCommandItem) => new Promise((resolve) => setTimeout(resolve, 1200));

export default function WorkforceCommandDemo() {
  return (
    <WorkforceCommand
      headingLevel={3}
      groups={WC_GROUPS}
      onRun={wcHandOff}
      onlineCount={3}
      description="Summon any agent or run a task from anywhere. One keystroke opens your whole workforce."
    />
  );
}
