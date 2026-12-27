# Message

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

One chat message: a bubble for the person, flowing text for the assistant, with avatar, name, time, attachments, actions and an error state.

```tsx
import { Message } from "@kilnui/react/glass";
```

Search words: chat bubble, chat message, assistant reply, message actions, copy regenerate, thumbs up, feedback, conversation turn.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Message, StreamingResponse } from "@kilnui/react/glass";
import { useState } from "react";

/* A research assistant answering a beekeeper: a question with a file, a reply with a table and its actions, and a
   reply that failed. Retry brings it back; Regenerate swaps in another wording. */
const QUESTION = "How long does a worker honey bee live? My hive log says the colony shrank fast in August.";

const ANSWERS = [
  "It depends on the season, because workers wear out from foraging rather than from age.\n\n| Workers born in | Typical life | Why |\n|:--|:-:|:--|\n| Spring and summer | 3 to 6 weeks | Heavy foraging |\n| Autumn | 4 to 6 months | They overwinter in the cluster |\n\nA fast drop in **August** is common: the queen lays less after midsummer while summer bees die off. Check for *Varroa* too, since a high mite load shortens lives further.",
  "Summer workers live about **3 to 6 weeks**; the \"winter bees\" raised in autumn live **4 to 6 months**. Your August drop fits the normal late-summer decline, but a mite count would rule out *Varroa*.",
];

const FOLLOW_UP = "Can you estimate my mite load from the log?";

const ESTIMATE = "From your sugar roll on 14 August: 9 mites in about 300 bees is **3 mites per 100 bees**.\n\nThat is at the usual treatment threshold for late summer, so treating now protects the winter bees being raised in September.";

export default function MessageDemo() {
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(true);
  const answer = ANSWERS[version % ANSWERS.length];
  return (
    <div className="flex w-full max-w-xl flex-col gap-6 rounded-panel bg-panel p-5 shadow-resting">
      <Message from="user" name="Mara" time="10:42 AM" attachments={[{ name: "hive-2-log-2026.csv", size: 48_200, type: "text/csv" }]} copyText={QUESTION} onEdit={() => {}}>
        {QUESTION}
      </Message>
      <Message from="assistant" name="Research assistant" time="10:42 AM" copyText={answer} onRegenerate={() => setVersion((v) => v + 1)} defaultFeedback="up" actionsVisibility="always">
        <StreamingResponse text={answer} />
      </Message>
      <Message from="user" name="Mara" time="10:44 AM" copyText={FOLLOW_UP}>
        {FOLLOW_UP}
      </Message>
      <Message
        from="assistant"
        name="Research assistant"
        time="10:44 AM"
        error={failed ? "The reply was cut off. Your question is saved." : undefined}
        onRetry={() => setFailed(false)}
        copyText={failed ? undefined : ESTIMATE}
        onFeedbackChange={() => {}}
      >
        {failed ? null : <StreamingResponse text={ESTIMATE} />}
      </Message>
    </div>
  );
}
```

## API

### Message

`Message(props: MessageProps)`. Defaults: `actionsVisibility = "hover"`, `animateIn = false`, `className = ""`.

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
```

### Also exported

```ts
/** Every word a Message writes itself. */
const messageLabels = {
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

export type MessageLabels = typeof messageLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/message. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/message.tsx`.
