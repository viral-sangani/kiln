# Streaming response

Liquid Glass theme · AI chat · recipe · ported from beUI (MIT)

An AI reply that streams in behind a caret, reading paragraphs, lists and inline code safely while they are half written.

```tsx
import { StreamingResponse } from "@kilnui/react/glass";
```

Search words: streaming text, typewriter, LLM output, markdown response, assistant answer, token stream, caret, stop generating.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, StreamingResponse, type StreamingResponseStatus } from "@kilnui/react/glass";
import { Play, Square } from "lucide-react";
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
    }, 40);
  };
  const stop = () => {
    window.clearInterval(timer.current);
    setState((s) => (s.status === "streaming" ? { ...s, status: "stopped" } : s));
  };
  return { ...state, play, stop };
}

/* A long answer from a research assistant about bees: a heading, a table, a code block and a list stream in behind a
   caret. It grows inside its own scroll box, so the page never jumps. Stop cuts it short. */
const ANSWER = `## Why bumblebees fly in the cold and honey bees don't

Bumblebees warm their flight muscles by shivering them with the wings unhooked, and their dense hair keeps the heat in. That lets them forage when honey bees stay home.

| Bee | Lowest flying temperature | Colony in winter |
|:--|--:|:--|
| *Bombus terrestris* | about 6 °C | Only new queens survive |
| *Apis mellifera* | about 12 °C | The whole colony clusters |
| *Osmia bicornis* | about 10 °C | Adults wait in cocoons |

To compare your own counts with the weather, join them by date:

\`\`\`python
import pandas as pd

counts = pd.read_csv("transect-counts.csv", parse_dates=["date"])
weather = pd.read_csv("station-daily.csv", parse_dates=["date"])
both = counts.merge(weather, on="date")
print(both.groupby(both.tmin.round())["bombus"].mean())
\`\`\`

A few things to keep in mind:

1. Counts below 10 °C are mostly **queens** in early spring.
2. Wind matters as much as temperature for small bees.
3. One cold morning says little; look at weeks of data.`;

export default function StreamingResponseDemo() {
  const reply = useScriptedStream(ANSWER);
  const streaming = reply.status === "streaming";
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <div tabIndex={0} role="region" aria-label="Answer" className="max-h-[32rem] w-full overflow-y-auto rounded-panel bg-panel p-5 shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal">
        <StreamingResponse text={reply.text} status={reply.status} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="secondary" leadingIcon={<Play />} disabled={streaming} onClick={() => reply.play(ANSWER)}>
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

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/streaming-response. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/streaming-response.tsx`.
