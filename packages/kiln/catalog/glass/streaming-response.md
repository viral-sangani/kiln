# Streaming response

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

An AI reply that streams in behind a caret, reading paragraphs, lists and inline code safely while they are half written.

```tsx
import { StreamingResponse } from "@kiln/ui/glass";
```

Search words: streaming text, typewriter, LLM output, markdown response, assistant answer, token stream, caret, stop generating.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { StreamingResponse, type StreamingResponseStatus } from "@kiln/ui/glass";
import { Play, Square } from "lucide-react";
import { useEffect, useRef } from "react";

/* Streaming: a scripted stream that plays a reply in a few characters at a time, the way a model sends it. Used by the
   Streaming response and Message list demos; in an app, the text and status come from your chat hook instead. */
function useScriptedStream(initial = "") {
  const [state, setState] = useState<{ text: string; status: StreamingResponseStatus }>({ text: initial, status: "done" });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const play = (full: string) => {
    window.clearInterval(timer.current);
    let at = 0;
    setState({ text: "", status: "streaming" });
    timer.current = window.setInterval(() => {
      at = Math.min(full.length, at + 3 + Math.floor(Math.random() * 6));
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

/* Streaming response: a reply with a numbered list, bold and inline code streams in behind a caret. Stop cuts it short. */
const KEY_ROTATION = `Here's how to rotate an API key without downtime:

1. Create a second key in **Settings → API keys**.
2. Deploy it next to the old one, for example as \`API_KEY_NEXT\`.
3. Switch traffic over, then revoke the old key.

Requests signed with the old key keep working until you revoke it, so there is no gap.`;

export default function StreamingResponseDemo() {
  const reply = useScriptedStream(KEY_ROTATION);
  const streaming = reply.status === "streaming";
  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-4">
      <div className="min-h-[248px] w-full rounded-panel bg-panel p-5 shadow-resting">
        <StreamingResponse text={reply.text} status={reply.status} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="secondary" leadingIcon={<Play />} disabled={streaming} onClick={() => reply.play(KEY_ROTATION)}>
          Stream it
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={<Square />} disabled={!streaming} onClick={reply.stop}>
          Stop
        </Button>
      </div>
    </div>
  );
}
```

## API

### StreamingResponse

`StreamingResponse(props: StreamingResponseProps)`. Defaults: `status = "done"`, `announce = true`, `stoppedLabel = "Response stopped"`, `className = ""`.

````ts
export interface StreamingResponseProps extends Omit<ComponentProps<"div">, "children"> {
  /** The reply so far, plain or Markdown-style: paragraphs, `-` and `1.` lists, `#` headings, ``` fences, `inline code` and **bold**. */
  text: string;
  /** Default "done". While "streaming", a caret follows the text and new words fade in. */
  status?: StreamingResponseStatus;
  /** Read the finished reply to screen readers once, when streaming ends. Default true. */
  announce?: boolean;
  /** Shown after a stopped reply. Default "Response stopped". */
  stoppedLabel?: string;
}
````

### Types

```ts
/** "streaming": text is still arriving. "done": it finished. "stopped": it was cut short, e.g. by the Stop button. */
export type StreamingResponseStatus = "streaming" | "done" | "stopped";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/streaming-response.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-chat/streaming-response` in the playground.
