# Message list

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

The scrolling conversation: it follows a streaming reply, lets go when you scroll up, offers Jump to latest with a count, and holds its place when older messages load.

```tsx
import { MessageList } from "@kilnui/react/glass";
```

Search words: chat scroll, stick to bottom, auto scroll, conversation log, message scroller, jump to latest, infinite scroll, chat thread.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Message, MessageList, StreamingResponse, type MessageFrom, type StreamingResponseStatus } from "@kilnui/react/glass";
import { MessageSquarePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* A scripted stream that plays a reply a few characters at a time, the way a model sends it. In an app, the text and
   status come from your chat hook instead. */
function useScriptedStream(initial = "") {
  const [state, setState] = useState<{ text: string; status: StreamingResponseStatus }>({ text: initial, status: "done" });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const play = (full: string) => {
    window.clearInterval(timer.current);
    let at = 0;
    let tick = 0;
    setState({ text: "", status: "streaming" });
    timer.current = window.setInterval(() => {
      tick += 1;
      at = Math.min(full.length, at + 4 + (tick % 5));
      setState({ text: full.slice(0, at), status: at >= full.length ? "done" : "streaming" });
      if (at >= full.length) window.clearInterval(timer.current);
    }, 45);
  };
  const stop = () => {
    window.clearInterval(timer.current);
    setState((s) => (s.status === "streaming" ? { ...s, status: "stopped" } : s));
  };
  return { ...state, play, stop };
}

/* A research assistant's thread about bees in a short box. Stream a reply and it stays in view; scroll up while it
   streams and the list lets go, with a Jump to latest button that counts new replies. Scroll to the top for older ones. */
interface ThreadRow {
  id: string;
  from: MessageFrom;
  text: string;
  time: string;
}

const THREAD: ThreadRow[] = [
  { id: "t1", from: "user", text: "Do solitary bees sting?", time: "9:02 AM" },
  { id: "t2", from: "assistant", text: "Only the females have a sting, and most solitary bees are **too small or too mild** to break human skin. They have no colony to defend, so they rarely try.", time: "9:02 AM" },
  { id: "t3", from: "user", text: "So a bee hotel by the back door is safe with kids around?", time: "9:05 AM" },
  { id: "t4", from: "assistant", text: "Yes. Mason and leafcutter bees will ignore you while they nest. Keep it at **head height or above** and facing south-east, out of the rain.", time: "9:05 AM" },
];

const OLDER_THREAD: ThreadRow[] = [
  { id: "o1", from: "user", text: "I want to help bees in a small garden.", time: "8:58 AM" },
  { id: "o2", from: "assistant", text: "Happy to help. What do you have: a lawn, borders, a balcony?", time: "8:58 AM" },
];

const LIVE_REPLY =
  "One more tip: clean the tubes every second winter, or swap in new ones, so mites and fungus don't build up.\n\n- Open them in **late autumn**, after the bees have sealed their cells\n- Keep live cocoons in a cool shed until April\n- Bamboo tubes with a closed end work best; drilled pine splits too easily\n\nWould you like a list of plants that flower from March to October?";

export default function MessageListDemo() {
  const [rows, setRows] = useState<ThreadRow[]>(THREAD);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [liveId, setLiveId] = useState<string | null>(null);
  const reply = useScriptedStream();
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const loadOlder = () => {
    if (loadingOlder || rows[0]?.id === OLDER_THREAD[0].id) return;
    setLoadingOlder(true);
    timer.current = window.setTimeout(() => {
      setRows((r) => [...OLDER_THREAD, ...r]);
      setLoadingOlder(false);
    }, 900);
  };
  const streamReply = () => {
    const id = `r${rows.length + 1}`;
    setRows((r) => [...r, { id, from: "assistant", text: LIVE_REPLY, time: "9:06 AM" }]);
    setLiveId(id);
    reply.play(LIVE_REPLY);
  };
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-3">
      <div className="h-80 w-full overflow-hidden rounded-panel bg-panel shadow-resting">
        <MessageList className="h-full" label="Conversation about bees" busy={reply.status === "streaming"} onReachTop={loadOlder} loadingOlder={loadingOlder}>
          {rows.map((row) => (
            <Message key={row.id} from={row.from} time={row.time} avatar={row.from === "user" ? false : undefined}>
              {row.from === "user" ? row.text : <StreamingResponse text={row.id === liveId ? reply.text : row.text} status={row.id === liveId ? reply.status : "done"} />}
            </Message>
          ))}
        </MessageList>
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<MessageSquarePlus />} disabled={reply.status === "streaming"} onClick={streamReply}>
        Stream a reply
      </Button>
    </div>
  );
}
```

## API

### MessageList

`MessageList(props: MessageListProps)`. Defaults: `follow = true`, `threshold = 48`, `busy = false`, `label = "Conversation"`, `loadingOlder = false`, `jumpLabel = "Jump to latest"`, `` unreadLabel = (n) => (n === 1 ? "1 new message" : `${n} new messages`) ``, `className = ""`, `contentClassName = "flex flex-col gap-6 p-4"`.

```ts
export interface MessageListProps extends NativeDiv {
  /** The messages, oldest first: usually one `Message` each, as direct children. */
  children?: ReactNode;
  /** Keep the newest message in view while it grows, as long as the reader stays near the end. Default true. */
  follow?: boolean;
  /** How close to the end, in px, still counts as at the end. Default 48. */
  threshold?: number;
  /** A reply is on its way; marks the conversation busy for screen readers. */
  busy?: boolean;
  /** Names the conversation for screen readers. Default "Conversation". */
  label?: string;
  /** Called when the reader scrolls to the top, e.g. to load older messages. Their arrival keeps the reading position. */
  onReachTop?: () => void;
  /** Older messages are loading: placeholder rows show above the first message. */
  loadingOlder?: boolean;
  /** Called with false when the reader scrolls away from the end, and true when they come back. */
  onFollowChange?: (following: boolean) => void;
  /** The jump button's text. Default "Jump to latest". */
  jumpLabel?: string;
  /** How the unread count reads to screen readers, e.g. (n) => `${n} new messages`. */
  unreadLabel?: (count: number) => string;
  /** Class for the column that holds the messages (default spacing: 24 px between messages, 16 px around). */
  contentClassName?: string;
  /** The other words it writes itself, to translate them, e.g. `{ loadingOlder: "Ältere Nachrichten werden geladen" }`. */
  labels?: Partial<MessageListLabels>;
}
```

### Types

```ts
/** The words Message list writes itself, besides `label`, `jumpLabel` and `unreadLabel`. */
export interface MessageListLabels {
  /** Names the placeholder rows while older messages load: "Loading earlier messages". */
  loadingOlder: string;
  /** Names the jump button when there are unread messages; `{jump}` is `jumpLabel`, `{unread}` the count: "{jump}, {unread}". */
  jumpWithUnread: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/message-list. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/message-list.tsx`.
