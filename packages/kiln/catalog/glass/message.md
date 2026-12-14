# Message

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

One chat message: a bubble for the person, flowing text for the assistant, with avatar, name, time, attachments, actions and an error state.

```tsx
import { Message } from "@kiln/ui/glass";
```

Search words: chat bubble, chat message, assistant reply, message actions, copy regenerate, thumbs up, feedback, conversation turn.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Message } from "@kiln/ui/glass";
import { StreamingResponse } from "@kiln/ui/glass";

/* Message: a short exchange with a teammate's file, a reply with its actions, and a reply that failed. Retry brings it
   back; Regenerate swaps in another wording. */
const QUESTION = "Which plans had the most cancellations last quarter?";

const ANSWERS = [
  "**Starter** had the most: 41 of the 63 cancellations, mostly in the first month.\n\n- Team: 17\n- Business: 5\n\nMost Starter cancellations name *price* as the reason.",
  "Starter leads with **41** cancellations (65%). Team follows with 17 and Business with 5. Two thirds of the Starter ones came in the first 30 days.",
];

const FOLLOW_UP = "Can you split Starter by signup month?";

const SPLIT = "Sure. Starter cancellations by signup month:\n\n1. July: 9\n2. August: 14\n3. September: 18\n\nSeptember's spike lines up with the trial change on `2026-09-02`.";

export default function MessageDemo() {
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(true);
  const answer = ANSWERS[version % ANSWERS.length];
  return (
    <div className="flex w-full max-w-xl flex-col gap-6 rounded-panel bg-panel p-5 shadow-resting">
      <Message
        from="user"
        name="Ada"
        time="10:42 AM"
        attachments={[{ name: "q3-cancellations.csv", size: 184_000, type: "text/csv" }]}
        copyText={QUESTION}
        onEdit={() => {
          /* Put the text back in your prompt input. */
        }}
      >
        {QUESTION}
      </Message>
      <Message
        from="assistant"
        name="Kiln assistant"
        time="10:42 AM"
        copyText={answer}
        onRegenerate={() => setVersion((v) => v + 1)}
        defaultFeedback="up"
        actionsVisibility="always"
      >
        <StreamingResponse text={answer} />
      </Message>
      <Message from="user" name="Ada" time="10:44 AM" copyText={FOLLOW_UP}>
        {FOLLOW_UP}
      </Message>
      <Message
        from="assistant"
        name="Kiln assistant"
        time="10:44 AM"
        error={failed ? "The reply was cut off. Your question is saved." : undefined}
        onRetry={() => setFailed(false)}
        copyText={failed ? undefined : SPLIT}
        onFeedbackChange={() => {}}
      >
        {failed ? null : <StreamingResponse text={SPLIT} />}
      </Message>
    </div>
  );
}
```

## API

### Message

`Message(props: MessageProps)`. Defaults: `actionsVisibility = "hover"`, `animateIn = false`, `copyLabel = "Copy message"`, `regenerateLabel = "Regenerate response"`, `editLabel = "Edit message"`, `helpfulLabel = "Good response"`, `notHelpfulLabel = "Bad response"`, `retryLabel = "Retry"`, `className = ""`.

```ts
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
  /** When the actions show. Default "hover". */
  actionsVisibility?: MessageActionsVisibility;
  /** More controls at the end of the actions row, e.g. a Share button. */
  toolbar?: ReactNode;
  /** Plays a short rise and pop as it mounts: pass true for messages that arrive while the chat is open, not for history. */
  animateIn?: boolean;
  /** Names the Copy action. Default "Copy message". */
  copyLabel?: string;
  /** Names the Regenerate action. Default "Regenerate response". */
  regenerateLabel?: string;
  /** Names the Edit action. Default "Edit message". */
  editLabel?: string;
  /** Names the thumbs up. Default "Good response". */
  helpfulLabel?: string;
  /** Names the thumbs down. Default "Bad response". */
  notHelpfulLabel?: string;
  /** The Retry button's label. Default "Retry". */
  retryLabel?: string;
}
```

### Types

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/message.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-chat/message` in the playground.
