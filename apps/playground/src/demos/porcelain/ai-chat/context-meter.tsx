"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { useEffect } from "react";
import { ContextMeter, type ContextMeterSegment, type ContextMeterVariant } from "@kiln/ui/porcelain";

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
