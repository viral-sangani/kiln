# Workforce showcase

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A landing section that introduces AI agents with a featured agent card between a faded neighbour and an empty slot, over a heading and a call to action.

```tsx
import { WorkforceShowcase } from "@kiln/ui/glass/blocks";
```

Search words: AI agents, agent cards, team section, hero section, AI workforce, feature section, landing page.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, toast } from "@kiln/ui/glass";
import { WorkforceShowcase, type WorkforceShowcaseAgent } from "@kiln/ui/glass/blocks";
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
```

## API

### WorkforceShowcase

A section that introduces AI agents: the featured agent's card in the middle, the one before it fading in on the
left and an empty card on the right that hints at the next hire, over a heading, a line of text and a call to
action. It lays itself out by its own width.

`WorkforceShowcase(props: WorkforceShowcaseProps)`. Defaults: `title = "Build your AI workforce"`, `headingLevel = 2`, `className = ""`.

```ts
export interface WorkforceShowcaseProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The team. The featured agent sits in the middle, the one before it fades in on the left. */
  agents: WorkforceShowcaseAgent[];
  /** Id of the agent in the middle (default the last one). */
  featured?: string;
  /** Adds a call button to the featured card, e.g. `(agent) => startCall(agent.id)`. */
  onAgentCall?: (agent: WorkforceShowcaseAgent) => void;
  /** Adds a settings button to the featured card, e.g. `(agent) => openSettings(agent.id)`. */
  onAgentConfigure?: (agent: WorkforceShowcaseAgent) => void;
  /** The heading under the cards (default "Build your AI workforce"). */
  title?: ReactNode;
  /** A line or two under the heading. */
  description?: ReactNode;
  /** The call to action under the text, e.g. an Add agent button. */
  action?: ReactNode;
  /** Level of the heading (default 2). */
  headingLevel?: HeadingLevel;
  className?: string;
}
```

### Types

```ts
/** An AI agent on the team. */
export interface WorkforceShowcaseAgent {
  /** Stable id, e.g. "agent-alex". */
  id: string;
  /** e.g. "Alex". */
  name: string;
  /** e.g. "Data analyst". */
  role: string;
  /** What it does, in a sentence or two; the card shows two lines. */
  description: string;
  /** When it last worked, as people read it, e.g. "2 hours ago". */
  lastActive?: string;
  /** Replaces the AI mark in the round avatar, e.g. an <img>. */
  avatar?: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/workforce-showcase.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/workforce-showcase` in the playground.
