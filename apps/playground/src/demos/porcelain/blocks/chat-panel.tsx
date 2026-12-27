"use client";

import { useState } from "react";
import type { MessageFeedback, PromptInputModel, PromptInputStatus } from "@kiln/ui/porcelain";
import { ChatPanel, type ChatPanelMessage, type ChatPanelSuggestion } from "@kiln/ui/porcelain/blocks";
import { CalendarClock, ChartLine, Mail } from "lucide-react";
import { useEffect, useRef } from "react";

// A scripted assistant stands in for a model: it thinks for a moment, then streams a canned reply. In an app, the
// messages and status come from your chat hook (useChat or similar) and ChatPanel only draws them.
const CHAT_MODELS: PromptInputModel[] = [
  { value: "swift", label: "Swift", description: "Fast answers for everyday questions" },
  { value: "deep", label: "Deep", description: "Slower; reasons through hard problems" },
];

const CHAT_SUGGESTIONS: ChatPanelSuggestion[] = [
  { prompt: "Summarize this week's signups", description: "Trends and the biggest changes", icon: <ChartLine /> },
  { prompt: "Draft a renewal email for Brightwater", description: "Friendly, under 120 words", icon: <Mail /> },
  { prompt: "When is the next billing run?", description: "Dates and what it includes", icon: <CalendarClock /> },
];

const CHAT_REPLIES: Record<string, { thought: string; text: string }> = {
  "Summarize this week's signups": {
    thought: "Signups: 612 this week against 540 last week.\nThe jump is on Tuesday and Wednesday, right after the pricing page update.",
    text: "Signups rose **13%** this week: 612 against 540.\n\n- Tuesday and Wednesday did most of it, after the pricing page update\n- Team plan trials doubled, from 38 to 77\n- Mobile signups dipped slightly, to 21%\n\nWant a chart of the daily numbers?",
  },
  "Draft a renewal email for Brightwater": {
    thought: "Brightwater renews on January 4 on the Business plan.\nKeep it short and mention the new audit log they asked about.",
    text: "Here's a draft:\n\nHi Priya,\n\nYour Business plan renews on **January 4**. Nothing changes on your side, and the audit log your team asked for is now live under Settings → Security.\n\nIf you'd like to adjust seats before the renewal, just reply here.\n\nThanks,\nSam",
  },
};

const CHAT_FALLBACK = {
  thought: "The next billing run is on the first of the month.\nIt covers renewals plus any seat changes since the last run.",
  text: "The next billing run is on **January 1**. It charges:\n\n1. Plan renewals due that day\n2. Seats added since December 1, prorated\n3. Usage over the included `API` quota\n\nInvoices go out by email within the hour.",
};

function chatTime() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export default function ChatPanelDemo() {
  const [messages, setMessages] = useState<ChatPanelMessage[]>([]);
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const timers = useRef<number[]>([]);
  const replyId = useRef<string | null>(null);
  const count = useRef(0);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
  const patch = (id: string, change: Partial<ChatPanelMessage>) => setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...change } : m)));

  const reply = (prompt: string, replaceId?: string) => {
    const { thought, text } = CHAT_REPLIES[prompt] ?? CHAT_FALLBACK;
    const id = replaceId ?? `a${++count.current}`;
    replyId.current = id;
    setStatus("submitted");
    later(500, () => {
      const message: ChatPanelMessage = { id, from: "assistant", text: "", status: "streaming", time: chatTime(), reasoning: { text: thought, status: "thinking" } };
      setMessages((list) => (replaceId ? list.map((m) => (m.id === id ? message : m)) : [...list, message]));
      setStatus("streaming");
    });
    later(2100, () => patch(id, { reasoning: { text: thought, status: "done", duration: 2 } }));
    let at = 0;
    const step = () => {
      at = Math.min(text.length, at + 4 + Math.floor(Math.random() * 6));
      const done = at >= text.length;
      patch(id, { text: text.slice(0, at), status: done ? "done" : "streaming" });
      if (done) setStatus("ready");
      else later(40, step);
    };
    later(2200, step);
  };

  return (
    <div className="h-[600px] w-full">
      <ChatPanel
        className="h-full"
        title="Workspace assistant"
        messages={messages}
        status={status}
        models={CHAT_MODELS}
        defaultModel="swift"
        suggestions={CHAT_SUGGESTIONS}
        emptyDescription="Ask about your customers, billing or signups. Answers use this workspace's data."
        placeholder="Ask anything about your workspace…"
        footnote="Answers can be wrong. Check important numbers."
        onSend={(text, attachments) => {
          const prompt = text || "What's in these files?";
          setMessages((list) => [...list, { id: `u${++count.current}`, from: "user", text: prompt, time: chatTime(), attachments }]);
          reply(prompt);
        }}
        onStop={() => {
          clear();
          const id = replyId.current;
          setMessages((list) =>
            list.map((m) =>
              m.id === id ? { ...m, status: m.status === "streaming" ? "stopped" : m.status, reasoning: m.reasoning && { ...m.reasoning, status: "done" } } : m,
            ),
          );
          setStatus("ready");
        }}
        onRegenerate={(id) => {
          const index = messages.findIndex((m) => m.id === id);
          const asked = messages.slice(0, index).findLast((m) => m.from === "user");
          clear();
          reply(asked?.text ?? "", id);
        }}
        onFeedback={(id, feedback: MessageFeedback) => patch(id, { feedback })}
        onNewChat={() => {
          clear();
          setMessages([]);
          setStatus("ready");
        }}
      />
    </div>
  );
}
