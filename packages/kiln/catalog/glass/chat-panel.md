# Chat panel

Liquid Glass theme · Blocks · block · original Kiln work

A complete AI chat: a header with the model and New chat, suggested prompts when empty, the streaming conversation and the message box, as a sidebar or a full pane.

```tsx
import { ChatPanel } from "@kilnui/react/glass/blocks";
```

Search words: AI chat, chatbot, assistant panel, copilot sidebar, chat UI, conversation, ChatGPT style, AI sidebar, chat app.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useEffect, useRef, useState } from "react";
import type { MessageFeedback, PromptInputModel, PromptInputStatus } from "@kilnui/react/glass";
import { ChatPanel, type ChatPanelMessage, type ChatPanelSuggestion } from "@kilnui/react/glass/blocks";
import { CalendarClock, ChartLine, Mail } from "lucide-react";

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
```

## API

### ChatPanel

`ChatPanel(props: ChatPanelProps)`. Defaults: `status = "ready"`, `emptyTitle = "How can I help?"`, `allowAttachments = true`, `assistantName = "Assistant"`, `variant = "pane"`, `title = "Assistant"`, `headingLevel = 2`, `className = ""`.

```ts
export interface ChatPanelProps extends Omit<ComponentProps<"section">, "action" | "placeholder" | "title"> {
  /** The conversation, oldest first. */
  messages: ChatPanelMessage[];
  /** The chat's state, e.g. from the AI SDK's `useChat`. "submitted" and "streaming" show Stop and mark the list busy. */
  status?: PromptInputStatus;
  /** Called with the text and files when the person sends, or picks a suggestion. */
  onSend?: (text: string, attachments: PromptInputAttachment[]) => void;
  /** Called by Stop while a reply is on its way. */
  onStop?: () => void;
  /** Called by New chat. The panel clears its own draft. */
  onNewChat?: () => void;
  /** Shows Regenerate on assistant replies. */
  onRegenerate?: (id: string) => void;
  /** Shows Retry on messages with an `error`. */
  onRetry?: (id: string) => void;
  /** Shows thumbs up and down on assistant replies. */
  onFeedback?: (id: string, feedback: MessageFeedback) => void;
  /** Called when the person edits one of their messages; the panel puts its text back in the prompt. */
  onEdit?: (id: string) => void;
  /** Models for the picker in the header. Leave it out to hide the picker. */
  models?: PromptInputModel[];
  /** The picked model, when you control it. */
  model?: string;
  /** The starting model when uncontrolled. */
  defaultModel?: string;
  /** Called with the model's value when one is picked. */
  onModelChange?: (model: string) => void;
  /** Prompts offered while the chat is empty. */
  suggestions?: ChatPanelSuggestion[];
  /** The empty chat's heading. Default "How can I help?". */
  emptyTitle?: ReactNode;
  /** A line under it, e.g. "Ask about your workspace, or start from a suggestion." */
  emptyDescription?: ReactNode;
  /** The prompt's placeholder. */
  placeholder?: string;
  /** Lets people attach files. Default true. */
  allowAttachments?: boolean;
  /** File types to take, e.g. "image/*,.pdf". */
  accept?: string;
  /** An error under the prompt, e.g. "Couldn't send. Check your connection." */
  error?: ReactNode;
  /** A small line under the prompt, e.g. "Answers can be wrong. Check important details." */
  footnote?: ReactNode;
  /** Names the assistant on the placeholder reply shown while a message is submitted. Default "Assistant". */
  assistantName?: string;
  /** Called when the reader scrolls to the top of the conversation, e.g. to load older messages. */
  onReachTop?: () => void;
  /** Older messages are loading. */
  loadingOlder?: boolean;
  /** "sidebar": docked beside your app, edge to edge. "pane": a card with a centred reading column. Default "pane". */
  variant?: "sidebar" | "pane";
  /** The panel's heading. Default "Assistant". */
  title?: ReactNode;
  /** More controls at the right of the header, e.g. a Close button for a sidebar. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the panel writes itself, e.g. `{ newChat: "Neuer Chat" }`. */
  labels?: Partial<ChatPanelLabels>;
  /** Replaces each message's own words, e.g. `{ copy: "Kopieren" }`. */
  messageLabels?: Partial<MessageLabels>;
  /** Replaces the prompt's own words, e.g. `{ send: "Senden" }`. */
  promptLabels?: Partial<PromptInputLabels>;
}
```

### Types

```ts
export interface ChatPanelMessage {
  id: string;
  from: MessageFrom;
  /** The text. The assistant's is read as Markdown-style text (lists, code, bold); the person's shows as written. */
  text?: string;
  /** More content after the text, e.g. a tool call card or a chart. */
  content?: ReactNode;
  /** Shown above the message, e.g. "Ada". */
  name?: string;
  /** Replaces the avatar; `false` shows none. */
  avatar?: ReactNode | false;
  /** When it was sent, e.g. "10:42 AM". */
  time?: string;
  /** Machine-readable time, e.g. "2026-12-10T10:42". */
  dateTime?: string;
  /** Files sent with it. */
  attachments?: MessageAttachment[];
  /** An assistant reply's state: "streaming" while it arrives, "stopped" when cut short. Default "done". */
  status?: StreamingResponseStatus;
  /** The model's reasoning before the reply, shown in a Reasoning disclosure. */
  reasoning?: { text: string; status?: ReasoningStatus; duration?: number };
  /** What went wrong with this message, e.g. "The reply was cut off." Retry shows when `onRetry` is set. */
  error?: string;
  /** The person's rating of an assistant reply. */
  feedback?: MessageFeedback;
}

export interface ChatPanelSuggestion {
  /** Sent as the message when it is picked, e.g. "Summarise this week's support tickets". */
  prompt: string;
  /** A shorter label for the card; defaults to the prompt. */
  label?: string;
  /** A muted line under the label. */
  description?: string;
  /** A 16 px glyph on the card. */
  icon?: ReactNode;
}

/** Every word the panel writes itself, for translation. */
export interface ChatPanelLabels {
  /** Names the button that starts over: "New chat". */
  newChat: string;
  /** Names the suggestions: "Suggestions". */
  suggestions: string;
  /** Names the conversation when `title` is a string: "Conversation with {title}". */
  conversationWith: string;
  /** Names it otherwise: "Conversation". */
  conversation: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/chat-panel. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/chat-panel.tsx`.
