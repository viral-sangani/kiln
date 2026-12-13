/*!
 * Kiln · Porcelain · Workforce showcase
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/elements/one/index.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens, Kiln's Icon button, Skeleton and AI sparkle; the agents, the featured one and the
 * call and settings actions come in as props, and the buttons only show when they do something; the side cards fade by
 * container width, not the window; the heading level is the caller's.
 */
"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Clock, Phone, Settings } from "lucide-react";
import { IconButton } from "../components/actions/icon-button.js";
import { AiSparkle } from "../components/ai-chat/generation-progress.js";
import { Skeleton } from "../components/feedback/skeleton.js";
import type { HeadingLevel } from "./parts.js";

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

/**
 * A section that introduces AI agents: the featured agent's card in the middle, the one before it fading in on the
 * left and an empty card on the right that hints at the next hire, over a heading, a line of text and a call to
 * action. It lays itself out by its own width.
 */
export function WorkforceShowcase({
  agents,
  featured,
  onAgentCall,
  onAgentConfigure,
  title = "Build your AI workforce",
  description,
  action,
  headingLevel = 2,
  className = "",
  ...rest
}: WorkforceShowcaseProps) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const at = Math.max(0, featured ? agents.findIndex((a) => a.id === featured) : agents.length - 1);
  const main = agents[at];
  const before = at > 0 ? agents[at - 1] : undefined;
  return (
    <section aria-labelledby={`${id}-title`} className={`@container flex w-full min-w-0 flex-col items-center gap-8 px-2 py-10 text-ink @xl:gap-10 @xl:py-14 ${className}`} {...rest}>
      {/* The side cards fade into the page instead of being cut at a hard edge. The padding leaves the shadows room. */}
      <div className="-my-8 w-full max-w-5xl overflow-hidden py-8 @xl:[mask-image:linear-gradient(to_right,transparent,black_22%,black_78%,transparent)]">
        <div className="flex items-stretch justify-center gap-6">
          {before && (
            <div inert aria-hidden className="hidden opacity-40 blur-[1px] @xl:block">
              <AgentCard agent={before} className="h-full" />
            </div>
          )}
          {main && <AgentCard agent={main} onCall={onAgentCall} onConfigure={onAgentConfigure} raised />}
          <div inert aria-hidden className="hidden opacity-60 @xl:block">
            <AgentCardSkeleton />
          </div>
        </div>
      </div>
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <div className="flex flex-col gap-2.5">
          <Heading id={`${id}-title`} className="text-balance text-heading font-semibold leading-8 tracking-[-0.02em] text-ink @xl:text-display-sm @xl:leading-9">
            {title}
          </Heading>
          {description && <p className="text-pretty text-body leading-6 text-ink-muted">{description}</p>}
        </div>
        {action}
      </div>
    </section>
  );
}

function AgentCard({
  agent,
  onCall,
  onConfigure,
  raised = false,
  className = "",
}: {
  agent: WorkforceShowcaseAgent;
  onCall?: (agent: WorkforceShowcaseAgent) => void;
  onConfigure?: (agent: WorkforceShowcaseAgent) => void;
  raised?: boolean;
  className?: string;
}) {
  return (
    <article aria-label={`${agent.name}, ${agent.role}`} className={`flex w-80 max-w-full shrink-0 flex-col rounded-panel bg-panel ${raised ? "shadow-floating" : "shadow-resting"} ${className}`}>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-ai-wash">{agent.avatar ?? <AiSparkle size={20} tone="text-ai-ink" />}</span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-body font-semibold leading-5 text-ink">{agent.name}</span>
            <span className="truncate text-body leading-5 text-ink-muted">{agent.role}</span>
          </div>
        </div>
        {/* The featured card shows all of its description; the faded neighbour only needs a hint of one. */}
        <p className={`text-body leading-6 text-ink-muted ${raised ? "" : "line-clamp-2"}`}>{agent.description}</p>
      </div>
      <div className="mt-auto flex min-h-13 items-center justify-between gap-3 border-t border-line-soft px-5 py-3">
        {agent.lastActive ? (
          <span className="flex min-w-0 items-center gap-1.5 text-caption leading-4 text-ink-muted">
            <Clock aria-hidden className="size-3.5 shrink-0" strokeWidth={1.75} />
            <span className="truncate">Last active {agent.lastActive}</span>
          </span>
        ) : (
          <span />
        )}
        {(onCall || onConfigure) && (
          <span className="flex shrink-0 items-center gap-1.5">
            {onCall && (
              <IconButton aria-label={`Call ${agent.name}`} variant="outline" size="xs" shape="square" onClick={() => onCall(agent)}>
                <Phone />
              </IconButton>
            )}
            {onConfigure && (
              <IconButton aria-label={`Configure ${agent.name}`} variant="outline" size="xs" shape="square" onClick={() => onConfigure(agent)}>
                <Settings />
              </IconButton>
            )}
          </span>
        )}
      </div>
    </article>
  );
}

function AgentCardSkeleton() {
  return (
    <div className="flex h-full w-80 shrink-0 flex-col rounded-panel bg-panel shadow-resting">
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <Skeleton shape="circle" width={40} height={40} shimmer={false} />
          <div className="flex flex-col gap-1.5">
            <Skeleton width={64} height={14} shimmer={false} />
            <Skeleton width={96} height={12} shimmer={false} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Skeleton height={12} shimmer={false} />
          <Skeleton width="80%" height={12} shimmer={false} />
        </div>
      </div>
      <div className="mt-auto flex min-h-13 items-center border-t border-line-soft px-5 py-3">
        <Skeleton width={128} height={12} shimmer={false} />
      </div>
    </div>
  );
}
