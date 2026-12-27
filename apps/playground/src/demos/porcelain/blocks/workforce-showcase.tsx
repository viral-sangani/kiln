"use client";

import { Button, toast } from "@kiln/ui/porcelain";
import { WorkforceShowcase, type WorkforceShowcaseAgent } from "@kiln/ui/porcelain/blocks";
import { UserPlus } from "lucide-react";

const WS_AGENTS: WorkforceShowcaseAgent[] = [
  {
    id: "agent-iris",
    name: "Iris",
    role: "Support agent",
    description: "Answers common questions in seconds, tags every ticket and hands tricky cases to the right teammate.",
    lastActive: "5 minutes ago",
  },
  {
    id: "agent-otto",
    name: "Otto",
    role: "Finance analyst",
    description: "Reconciles invoices against the ledger each night and flags anything that does not add up by morning.",
    lastActive: "1 hour ago",
  },
];

export default function WorkforceShowcaseDemo() {
  return (
    <WorkforceShowcase
      headingLevel={3}
      agents={WS_AGENTS}
      description="Deploy specialised agents that work around the clock, from support to finance, each one built for a single role."
      onAgentCall={(agent) => toast(`Calling ${agent.name}…`)}
      onAgentConfigure={(agent) => toast(`${agent.name}'s settings`, { description: "Tools, permissions and working hours." })}
      action={
        <Button shape="rounded" leadingIcon={<UserPlus />}>
          Add agent
        </Button>
      }
    />
  );
}
