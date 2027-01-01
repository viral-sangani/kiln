"use client";

/*
 * Kiln blocks · Chat panel. Original Kiln work, composed from Kiln's AI chat components; its shape follows beUI's
 * chat-app.tsx and ai-sidebar.tsx (an assistant beside your app or filling a pane, folding to fit its own width),
 * without their code.
 * An assistant panel: a header with the title, the model and New chat; the conversation, with reasoning, streamed
 * replies and message actions; suggested prompts while it is empty; and the prompt input. It lays itself out by its
 * own width, so it works as a narrow sidebar or a full pane.
 */

import { useId, useRef, useState, type ReactNode, type ComponentProps } from "react";
import { SquarePen } from "lucide-react";
import { IconButton } from "../components/actions/icon-button.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { Message, type MessageAttachment, type MessageFeedback, type MessageFrom, type MessageLabels } from "../components/ai-chat/message.js";
import { MessageList } from "../components/ai-chat/message-list.js";
import {
  PromptInput,
  PromptInputModelPicker,
  type PromptInputAttachment,
  type PromptInputLabels,
  type PromptInputModel,
  type PromptInputStatus,
} from "../components/ai-chat/prompt-input.js";
import { Reasoning, type ReasoningStatus } from "../components/ai-chat/reasoning.js";
import { StreamingResponse, type StreamingResponseStatus } from "../components/ai-chat/streaming-response.js";
import { AiSparkle } from "../components/ai-chat/generation-progress.js";
import type { HeadingLevel } from "./parts.js";
import { fillLabel } from "../../../core/controls.js";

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

const DEFAULT_LABELS: ChatPanelLabels = {
  newChat: "New chat",
  suggestions: "Suggestions",
  conversationWith: "Conversation with {title}",
  conversation: "Conversation",
};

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

const EMPTY_HEADING = { 2: "h3", 3: "h4", 4: "h4" } as const;

export function ChatPanel({
  messages,
  status = "ready",
  onSend,
  onStop,
  onNewChat,
  onRegenerate,
  onRetry,
  onFeedback,
  onEdit,
  models,
  model,
  defaultModel,
  onModelChange,
  suggestions,
  emptyTitle = "How can I help?",
  emptyDescription,
  placeholder,
  allowAttachments = true,
  accept,
  error,
  footnote,
  assistantName = "Assistant",
  onReachTop,
  loadingOlder,
  variant = "pane",
  title = "Assistant",
  action,
  headingLevel = 2,
  labels,
  messageLabels,
  promptLabels,
  className = "",
  ...rest
}: ChatPanelProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const Heading = `h${headingLevel}` as const;
  const headingId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  // Messages already there when the panel opened stay still; ones that arrive later rise in.
  const [initial] = useState(() => new Set(messages.map((m) => m.id)));
  const busy = status === "submitted" || status === "streaming";
  const empty = messages.length === 0;
  const pane = variant === "pane";
  const column = pane ? "mx-auto w-full max-w-3xl" : "w-full";
  // Sent, and the reply hasn't started: a placeholder reply holds its place.
  const waiting = status === "submitted" && messages[messages.length - 1]?.from === "user";
  const lastReply = [...messages].reverse().find((m) => m.from === "assistant");

  const send = (text: string, attachments: PromptInputAttachment[]) => onSend?.(text, attachments);
  const edit = (m: ChatPanelMessage) => {
    setDraft(m.text ?? "");
    onEdit?.(m.id);
    input.current?.focus();
  };

  return (
    <section {...rest}
      aria-labelledby={headingId}
      className={`@container/chat flex h-full min-h-[480px] w-full min-w-0 flex-col overflow-hidden bg-panel kiln-glass-panel text-ink ${
        pane ? "rounded-panel shadow-resting" : "border-s border-line"
      } ${className}`}
    >
      <header className="kiln-glass-bar flex h-14 shrink-0 items-center gap-2 border-b border-line-faint px-3 @lg/chat:px-4">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-control-xs bg-ai-wash text-ai-ink">
          <AiSparkle size={16} tone="text-ai-ink" />
        </span>
        <Heading id={headingId} className="min-w-0 truncate text-body font-medium leading-5 text-ink">
          {title}
        </Heading>
        {models && models.length > 0 && (
          <PromptInputModelPicker models={models} value={model} defaultValue={defaultModel} onValueChange={onModelChange} side="bottom" disabled={busy} />
        )}
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <IconButton
            aria-label={t.newChat}
            variant="ghost"
            size="sm"
            disabled={empty && !draft}
            onClick={() => {
              setDraft("");
              onNewChat?.();
            }}
          >
            <SquarePen strokeWidth={1.5} />
          </IconButton>
          {action}
        </div>
      </header>

      {empty ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-4 py-8">
          <span aria-hidden className="grid size-10 place-items-center rounded-control bg-ai-wash text-ai-ink">
            <AiSparkle size={20} tone="text-ai-ink" />
          </span>
          <EmptyState title={emptyTitle} description={emptyDescription} headingAs={EMPTY_HEADING[headingLevel]} className="-mt-3" />
          {suggestions && suggestions.length > 0 && (
            <ul aria-label={t.suggestions} className="grid w-full max-w-xl grid-cols-1 gap-2 @md/chat:grid-cols-2">
              {suggestions.map((s) => (
                <li key={s.prompt} className="min-w-0 wrap-anywhere @md/chat:last:odd:col-span-full">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => send(s.prompt, [])}
                    className="flex h-full w-full items-start gap-3 rounded-nested bg-panel p-3 text-start shadow-control outline-none transition-colors hover:bg-inset focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:pointer-events-none disabled:opacity-50"
                  >
                    {s.icon && (
                      <span aria-hidden className="mt-0.5 grid size-4 shrink-0 place-items-center text-ink-muted [&>svg]:size-4">
                        {s.icon}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-label font-medium leading-5 text-ink">{s.label ?? s.prompt}</span>
                      {s.description && <span className="mt-0.5 block text-caption leading-4 text-ink-muted">{s.description}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <MessageList
          busy={busy}
          label={typeof title === "string" ? fillLabel(t.conversationWith, { title }) : t.conversation}
          onReachTop={onReachTop}
          loadingOlder={loadingOlder}
          className="min-h-0 flex-1"
          contentClassName={`flex flex-col gap-6 px-3 py-4 @lg/chat:px-4 @lg/chat:py-5 ${column}`}
        >
          {messages.map((m) => {
            const streaming = m.status === "streaming";
            const assistant = m.from === "assistant";
            return (
              <Message
                key={m.id}
                from={m.from}
                name={m.name}
                avatar={m.avatar}
                time={m.time}
                dateTime={m.dateTime}
                attachments={m.attachments}
                animateIn={!initial.has(m.id)}
                copyText={m.text && !streaming ? m.text : undefined}
                onRegenerate={assistant && onRegenerate && !busy ? () => onRegenerate(m.id) : undefined}
                onEdit={!assistant && m.text ? () => edit(m) : undefined}
                feedback={assistant ? m.feedback : undefined}
                onFeedbackChange={assistant && onFeedback ? (f) => onFeedback(m.id, f) : undefined}
                error={m.error}
                onRetry={m.error && onRetry ? () => onRetry(m.id) : undefined}
                // The newest reply keeps its actions in view; older ones show them on hover or focus.
                actionsVisibility={streaming ? "hidden" : m === lastReply ? "always" : "hover"}
                labels={messageLabels}
              >
                {assistant ? (
                  <>
                    {m.reasoning && (
                      <Reasoning status={m.reasoning.status} duration={m.reasoning.duration} className="mb-2">
                        {m.reasoning.text}
                      </Reasoning>
                    )}
                    {(m.text || streaming) && !(m.reasoning?.status === "thinking" && !m.text) && <StreamingResponse text={m.text ?? ""} status={m.status ?? "done"} />}
                    {m.content}
                  </>
                ) : (
                  m.text
                )}
              </Message>
            );
          })}
          {waiting && (
            <Message key="pending" from="assistant" name={assistantName} actionsVisibility="hidden" animateIn labels={messageLabels}>
              <StreamingResponse text="" status="streaming" announce={false} />
            </Message>
          )}
        </MessageList>
      )}

      <div className="shrink-0 px-3 pb-3 @lg/chat:px-4 @lg/chat:pb-4">
        <div className={column}>
          <PromptInput
            ref={input}
            value={draft}
            onValueChange={setDraft}
            onSubmit={send}
            status={status}
            onStop={onStop}
            placeholder={placeholder}
            allowAttachments={allowAttachments}
            accept={accept}
            error={error}
            maxRows={6}
            labels={promptLabels}
          />
          {footnote && <p className="mt-2 text-center text-caption leading-4 text-ink-muted">{footnote}</p>}
        </div>
      </div>
    </section>
  );
}
