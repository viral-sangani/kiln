# Context meter

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

Shows how full an AI chat's context window is, what fills it, and warns with an offer to compact near the limit.

```tsx
import { ContextMeter } from "@kilnui/react/glass";
```

Search words: token usage, context window, token counter, usage ring, context limit, compact conversation, LLM tokens.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, ContextMeter, type ContextMeterSegment, type ContextMeterVariant } from "@kilnui/react/glass";
import { useEffect, useState } from "react";
import { MessageSquarePlus } from "lucide-react";

/* Context meter: how full a chat's context window is. Add replies to fill it; near the limit it warns and offers to
   compact the conversation into a summary. Hover or focus the meter for the breakdown. */
const CONTEXT_LIMIT = 200_000;

const FIXED_CONTEXT: ContextMeterSegment[] = [
  { key: "system", label: "System prompt", tokens: 3_200 },
  { key: "tools", label: "Tool definitions", tokens: 11_800 },
  { key: "files", label: "Attached files", tokens: 46_500 },
];

const ROOM_FOR_MESSAGES = CONTEXT_LIMIT - FIXED_CONTEXT.reduce((sum, s) => sum + s.tokens, 0);

export default function ContextMeterDemo() {
  const [variant, setVariant] = useState<ContextMeterVariant>("ring");
  const [messages, setMessages] = useState(62_400);
  const [compacting, setCompacting] = useState(false);
  // Compacting swaps the conversation for a short summary.
  useEffect(() => {
    if (!compacting) return;
    const timer = setTimeout(() => {
      setMessages(7_900);
      setCompacting(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, [compacting]);
  const segments = [...FIXED_CONTEXT, { key: "messages", label: "Messages", tokens: messages }];
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <ContextMeter variant={variant} segments={segments} limit={CONTEXT_LIMIT} compacting={compacting} onCompact={() => setCompacting(true)} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          leadingIcon={<MessageSquarePlus />}
          disabled={compacting}
          onClick={() => setMessages((m) => Math.min(m + 24_000, ROOM_FOR_MESSAGES - 1_500))}
        >
          Add a long reply
        </Button>
        {(["ring", "bar"] as const).map((v) => (
          <Button key={v} size="sm" variant={variant === v ? "secondary" : "ghost"} aria-pressed={variant === v} onClick={() => setVariant(v)}>
            {v === "ring" ? "Ring" : "Bar"}
          </Button>
        ))}
      </div>
    </div>
  );
}
```

## API

### ContextMeter

`ContextMeter(props: ContextMeterProps)`. Defaults: `variant = "ring"`, `warnAt = 0.8`, `dangerAt = 0.95`, `locale = "en-US"`, `formatTokens = compactIn(locale)`, `side = "top"`, `title = "Context window"`, `compacting = false`, `compactLabel = "Compact"`, `warningLabel = "Nearing the limit. Compact the chat to free up room."`, `dangerLabel = "Almost full. The oldest messages will be dropped next."`, `freeLabel = "Free"`, `className = ""`.

```ts
export interface ContextMeterProps extends Omit<ComponentProps<"button">, "children" | "title"> {
  /** What fills the context window, in order. The meter shows their sum. */
  segments: ContextMeterSegment[];
  /** The window's size in tokens, e.g. 200000. */
  limit: number;
  /** A small ring with the percent, or a short bar. */
  variant?: ContextMeterVariant;
  /** Share of the window (0 to 1) where the warning starts, e.g. 0.8. */
  warnAt?: number;
  /** Share of the window (0 to 1) where it turns critical, e.g. 0.95. */
  dangerAt?: number;
  /** Formats a token count. Default: compact in `locale`, e.g. "42.1k". */
  formatTokens?: (tokens: number) => string;
  /** The locale token counts are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Which side the breakdown prefers; it flips when there is no room. */
  side?: "top" | "bottom";
  /** The breakdown's heading and the start of the meter's name, e.g. "Context". */
  title?: string;
  /** Shows a Compact button beside the meter once it reaches the warning; shrink the segments yourself. */
  onCompact?: () => void;
  /** The Compact button shows a spinner while your compaction runs. */
  compacting?: boolean;
  /** The Compact button's text, e.g. "Summarize". */
  compactLabel?: string;
  /** The line under the breakdown at the warning level. */
  warningLabel?: string;
  /** The line under the breakdown near the limit. */
  dangerLabel?: string;
  /** The row for what is left, e.g. "Available". */
  freeLabel?: string;
  /** The other words it writes itself, to translate them, e.g. `{ usage: "{used} von {limit} Tokens" }`. */
  labels?: Partial<ContextMeterLabels>;
}
```

### Types

```ts
export type ContextMeterVariant = "ring" | "bar";

export type ContextMeterLevel = "normal" | "warning" | "danger";

export interface ContextMeterSegment {
  /** A stable key. */
  key: string;
  /** What it is, e.g. "System prompt", "Messages", "Files" or "Tools". */
  label: string;
  /** Tokens it takes, e.g. 18400. */
  tokens: number;
}

/** The words Context meter writes itself, besides the props above. `{percent}` comes written in `locale`, e.g. "42%". */
export interface ContextMeterLabels {
  /** The meter's name: "{title}: {percent} used, {used} of {limit} tokens". */
  name: string;
  /** Its name at the warning level: "{title}: {percent} used, {used} of {limit} tokens. Nearing the limit". */
  nameWarning: string;
  /** Its name near the limit: "{title}: {percent} used, {used} of {limit} tokens. Almost full". */
  nameDanger: string;
  /** The line under the breakdown's heading: "{used} of {limit} tokens". */
  usage: string;
  /** Announced on crossing into the warning or near the limit; `{message}` is the level's line: "{title} {percent} full. {message}". */
  crossed: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/context-meter. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/context-meter.tsx`.
