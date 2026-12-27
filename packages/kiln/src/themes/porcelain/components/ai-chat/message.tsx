/*!
 * Kiln · Porcelain · Message
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/message.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/agents/message-bubble.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Also from beUI (https://github.com/starc007/ui-components), components/agents/streaming-response.tsx (the actions row) @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one component instead of beUI's compound parts; tokens and utilities; plain English label props
 * instead of beUI's translation helpers; a bubble for the person and flowing text for the assistant; avatar, name and
 * time; copy, regenerate, thumbs up and down and edit, shown on hover and on keyboard focus (and always on touch
 * screens); attachments; an error state with Retry; reduced motion fades instead of popping; the assistant's avatar
 * is Kiln's AI mark (AiSparkle).
 */
"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { CircleAlert, FileText, Pencil, RotateCcw, RotateCw, ThumbsDown, ThumbsUp } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { formatBytes, isImageType } from "../../../../core/files.js";
import { Button } from "../actions/button.js";
import { CopyButton } from "../actions/copy-button.js";
import { IconButton } from "../actions/icon-button.js";
import { AiSparkle } from "./generation-progress.js";

/** Who wrote it: the person ("user") or the model ("assistant"). */
export type MessageFrom = "user" | "assistant";
/** A thumbs up, a thumbs down, or no rating. */
export type MessageFeedback = "up" | "down" | null;
/** "hover": the actions show on hover and keyboard focus (always on touch screens). "always": they stay. "hidden": none, e.g. while streaming. */
export type MessageActionsVisibility = "hover" | "always" | "hidden";

export interface MessageAttachment {
  /** Unique key; defaults to the name. */
  id?: string;
  /** The file name, e.g. "floor-plan.png". It is the image's alt text too. */
  name: string;
  /** Size in bytes, shown as "1.2 MB". */
  size?: number;
  /** MIME type, e.g. "image/png". Images with a `url` show as thumbnails. */
  type?: string;
  /** Where the file is. Files with a URL open in a new tab. */
  url?: string;
}

type NativeArticle = Omit<ComponentProps<"article">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface MessageProps extends NativeArticle {
  /** "user" shows a bubble on the right; "assistant" flows as plain text on the left, after its avatar. */
  from: MessageFrom;
  /** The message: text, a `StreamingResponse`, `Reasoning`, a code block or any node. A string keeps its line breaks. */
  children?: ReactNode;
  /** Shown above the message and used to name it, e.g. "Ada" or "Kiln assistant". */
  name?: string;
  /** Replaces the avatar, e.g. `<Avatar name="Ada" size="sm" />`. The assistant gets a sparkle by default; `false` shows none. */
  avatar?: ReactNode | false;
  /** When it was sent, shown after the name, e.g. "10:42 AM". */
  time?: string;
  /** Machine-readable time for the `<time>` element, e.g. "2026-12-10T10:42". */
  dateTime?: string;
  /** Files sent with it: images as thumbnails, other files as cards. */
  attachments?: MessageAttachment[];
  /** The plain text the Copy action copies. Copy shows only when it is set. */
  copyText?: string;
  /** Shows Regenerate (assistant messages). */
  onRegenerate?: () => void;
  /** Shows Edit (your own messages), e.g. to put the text back in the prompt. */
  onEdit?: () => void;
  /** The rating, when you control it. Thumbs show on assistant messages when this, `defaultFeedback` or `onFeedbackChange` is set. */
  feedback?: MessageFeedback;
  /** The starting rating when uncontrolled. */
  defaultFeedback?: MessageFeedback;
  /** Called with the new rating; pressing the chosen thumb again gives null. */
  onFeedbackChange?: (feedback: MessageFeedback) => void;
  /** What went wrong, e.g. "The reply was cut off." It shows under the message in red, with Retry when `onRetry` is set. */
  error?: ReactNode;
  /** Shows Retry with the error. */
  onRetry?: () => void;
  /**
   * When the actions show. Default "hover": on a mouse they appear in the space below the message, so leave 24 px
   * (`gap-6`) between messages. On a touch screen they always show.
   */
  actionsVisibility?: MessageActionsVisibility;
  /** More controls at the end of the actions row, e.g. a Share button. */
  toolbar?: ReactNode;
  /** Plays a short rise and pop as it mounts: pass true for messages that arrive while the chat is open, not for history. */
  animateIn?: boolean;
  /** Replaces the words it writes itself, e.g. `{ copy: "Nachricht kopieren", you: "Du" }`. */
  labels?: Partial<MessageLabels>;
}

/** Every word a Message writes itself. */
export const messageLabels = {
  /** Names a message from the person when it has no `name`. */
  you: "You",
  /** Names a reply when it has no `name`. */
  assistant: "Assistant",
  attachments: "Attachments",
  actions: "Message actions",
  copy: "Copy message",
  regenerate: "Regenerate response",
  edit: "Edit message",
  helpful: "Good response",
  notHelpful: "Bad response",
  retry: "Retry",
};

export type MessageLabels = typeof messageLabels;

const enter = { type: "spring", stiffness: 480, damping: 32, mass: 0.62 } as const;

export function Message({
  from,
  children,
  name,
  avatar,
  time,
  dateTime,
  attachments,
  copyText,
  onRegenerate,
  onEdit,
  feedback: feedbackProp,
  defaultFeedback,
  onFeedbackChange,
  error,
  onRetry,
  actionsVisibility = "hover",
  toolbar,
  animateIn = false,
  labels,
  className = "",
  style,
  ...rest
}: MessageProps) {
  const reduce = useReduceMotion();
  const user = from === "user";
  const [ownFeedback, setOwnFeedback] = useState<MessageFeedback>(defaultFeedback ?? null);
  const feedback = feedbackProp === undefined ? ownFeedback : feedbackProp;
  const rate = (next: Exclude<MessageFeedback, null>) => {
    const value = feedback === next ? null : next;
    if (feedbackProp === undefined) setOwnFeedback(value);
    onFeedbackChange?.(value);
  };
  const rated = !user && (feedbackProp !== undefined || defaultFeedback !== undefined || onFeedbackChange !== undefined);

  const face =
    avatar === false ? null : avatar !== undefined ? (
      avatar
    ) : user ? null : (
      <span aria-hidden className="grid size-8 place-items-center rounded-full bg-ai-wash text-ai-ink">
        <AiSparkle size={16} tone="text-ai-ink" />
      </span>
    );
  const words = { ...messageLabels, ...labels };
  const label = rest["aria-label"] ?? `${name ?? (user ? words.you : words.assistant)}${time ? `, ${time}` : ""}`;

  const hasActions = actionsVisibility !== "hidden" && (copyText !== undefined || (!user && onRegenerate) || (user && onEdit) || rated || toolbar);
  // Hidden until the row is hovered or something in it has keyboard focus; always there on touch screens. The hidden row
  // hangs in the space below the message instead of adding to it, so a conversation keeps one even gap.
  const reveal =
    actionsVisibility === "hover"
      ? "-mb-6 opacity-0 transition-opacity duration-150 group-hover/message:opacity-100 group-focus-within/message:opacity-100 [@media(hover:none)]:mb-0 [@media(hover:none)]:opacity-100"
      : "";

  return (
    <motion.article
      data-from={from}
      {...rest}
      aria-label={label}
      initial={animateIn ? (reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }) : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? { duration: 0.12 } : enter}
      style={{ transformOrigin: user ? "100% 100%" : "0% 100%", ...style }}
      className={`group/message flex w-full items-start gap-3 ${user ? "flex-row-reverse" : ""} ${className}`}
    >
      {face && <div className="shrink-0">{face}</div>}
      <div className={`flex min-w-0 flex-1 flex-col gap-1.5 ${user ? "items-end" : "items-start"}`}>
        {(name || time) && (
          <p className={`flex min-h-5 items-baseline gap-2 text-caption leading-4 text-ink-muted ${face && !user ? "pt-1.5" : ""}`}>
            {name && <span className="font-medium text-ink">{name}</span>}
            {time && (
              <time dateTime={dateTime} className="tabular-nums">
                {time}
              </time>
            )}
          </p>
        )}

        {attachments && attachments.length > 0 && (
          <ul aria-label={words.attachments} className={`flex max-w-full flex-wrap gap-2 ${user ? "justify-end" : ""}`}>
            {attachments.map((a) => (
              <li key={a.id ?? a.name} className="min-w-0 max-w-full">
                <AttachmentTile attachment={a} />
              </li>
            ))}
          </ul>
        )}

        {children !== undefined &&
          children !== null &&
          children !== "" &&
          (user ? (
            // The corner by the speaker is tighter, so the bubble points at who said it.
            <div
              className={`max-w-[85%] rounded-panel rounded-ee-mini bg-tint px-4 py-2.5 text-body leading-6 text-ink break-words ${
                typeof children === "string" ? "whitespace-pre-wrap" : ""
              }`}
            >
              {children}
            </div>
          ) : (
            // Without a name line, the first line of text sits level with the avatar's centre.
            <div className={`w-full min-w-0 text-body leading-6 text-ink break-words ${typeof children === "string" ? "whitespace-pre-wrap" : ""} ${!name && !time && face ? "pt-1" : ""}`}>
              {children}
            </div>
          ))}

        {error && (
          <div className="flex w-full max-w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-control bg-critical-wash px-3.5 py-2 text-body leading-5 text-critical-ink">
            {/* A 12rem basis: on a narrow column Retry drops below the text instead of squeezing it. */}
            <span className="flex min-w-0 flex-1 basis-48 items-start gap-2">
              <CircleAlert size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
              <span className="min-w-0">{error}</span>
            </span>
            {onRetry && (
              <Button size="xs" variant="secondary" leadingIcon={<RotateCw strokeWidth={1.75} />} onClick={onRetry}>
                {words.retry}
              </Button>
            )}
          </div>
        )}

        {hasActions && (
          <div role="group" aria-label={words.actions} className={`-mx-1 flex items-center gap-0.5 ${reveal}`}>
            {copyText !== undefined && <CopyButton value={copyText} size="sm" aria-label={words.copy} />}
            {user && onEdit && (
              <IconButton aria-label={words.edit} size="xs" onClick={onEdit}>
                <Pencil strokeWidth={1.5} />
              </IconButton>
            )}
            {!user && onRegenerate && (
              <IconButton aria-label={words.regenerate} size="xs" onClick={onRegenerate}>
                <RotateCcw strokeWidth={1.5} />
              </IconButton>
            )}
            {rated && (
              <>
                {/* A chosen rating fills in, so the choice reads at a glance. */}
                <IconButton aria-label={words.helpful} aria-pressed={feedback === "up"} size="xs" variant={feedback === "up" ? "soft" : "ghost"} onClick={() => rate("up")}>
                  <ThumbsUp strokeWidth={1.5} className={feedback === "up" ? "fill-current" : ""} />
                </IconButton>
                <IconButton aria-label={words.notHelpful} aria-pressed={feedback === "down"} size="xs" variant={feedback === "down" ? "soft" : "ghost"} onClick={() => rate("down")}>
                  <ThumbsDown strokeWidth={1.5} className={feedback === "down" ? "fill-current" : ""} />
                </IconButton>
              </>
            )}
            {toolbar}
          </div>
        )}
      </div>
    </motion.article>
  );
}

/** An image as a thumbnail, any other file as a card with its name and size. A file with a URL is a link. */
function AttachmentTile({ attachment: a }: { attachment: MessageAttachment }) {
  if (isImageType(a.type) && a.url) {
    return (
      <a
        href={a.url}
        target="_blank"
        rel="noreferrer"
        className="block overflow-hidden rounded-nested shadow-hairline outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
      >
        <img src={a.url} alt={a.name} className="h-24 w-auto max-w-56 object-cover" />
      </a>
    );
  }
  const body = (
    <>
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-control-sm bg-tint text-ink-muted">
        <FileText size={16} strokeWidth={1.5} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-label font-medium leading-5 text-ink">{a.name}</span>
        {a.size !== undefined && <span className="text-caption leading-4 tabular-nums text-ink-muted">{formatBytes(a.size)}</span>}
      </span>
    </>
  );
  const tile = "flex h-12 max-w-64 min-w-0 items-center gap-2.5 rounded-nested bg-panel py-2 ps-2 pe-3.5 shadow-control";
  return a.url ? (
    <a
      href={a.url}
      target="_blank"
      rel="noreferrer"
      className={`${tile} outline-none transition-colors hover:bg-inset focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel`}
    >
      {body}
    </a>
  ) : (
    <span className={tile}>{body}</span>
  );
}
