# Dot waveform

Liquid Glass theme · AI chat · recipe · original Kiln work

A voice level as rising and falling hills of dots, for a listening or dictation screen.

```tsx
import { DotWaveform } from "@kilnui/react/glass";
```

Search words: audio visualizer, voice visualizer, listening, sound wave, equalizer, dot matrix, microphone level, speech, waveform.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useReduceMotion } from "@kilnui/react";
import { Button, DotWaveform } from "@kilnui/react/glass";
import { Mic, Square } from "lucide-react";
import { useMotionValue } from "motion/react";
import { useEffect, useState } from "react";

/* A dictation screen with a made-up voice: loud on words, quiet between them. In an app the level comes from the
   microphone, through an AnalyserNode. */
const SYLLABLES = [0.2, 0.85, 0.6, 0.95, 0.4, 0.1, 0.7, 1, 0.55, 0.8, 0.15, 0.05, 0.9, 0.65, 0.75, 0.3];

export default function DotWaveformDemo() {
  const [listening, setListening] = useState(true);
  const reduce = useReduceMotion();
  const level = useMotionValue(SYLLABLES[1]!);
  useEffect(() => {
    if (!listening || reduce) return;
    let beat = 0;
    const timer = setInterval(() => level.set(SYLLABLES[beat++ % SYLLABLES.length]!), 170);
    return () => clearInterval(timer);
  }, [listening, level, reduce]);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6 text-ink">
      <p className="text-label text-ink-muted">{listening ? "Listening" : "Paused"}</p>
      <DotWaveform active={listening} level={level} rows={12} columns={46} />
      <Button variant={listening ? "secondary" : "primary"} leadingIcon={listening ? <Square /> : <Mic />} onClick={() => setListening(!listening)}>
        {listening ? "Stop" : "Listen"}
      </Button>
    </div>
  );
}
```

## API

### DotWaveform

A row of dot columns that rise and fall with a voice, for a listening or speaking state. Pass the input level and it
draws the hills, or pass a height per column. With reduced motion the hills hold their shape and only their height
follows the level. It takes the text colour.

`DotWaveform(props: DotWaveformProps)`. Defaults: `level = 0.6`, `active = true`, `columns = 40`, `rows = 9`, `size = "md"`, `className = ""`.

```ts
export interface DotWaveformProps extends Omit<ComponentProps<"div">, "children"> {
  /** The live input level from 0 to 1, as a number or a MotionValue, e.g. from an AnalyserNode. Default 0.6. */
  level?: number | MotionValue<number>;
  /** Your own height for each column, 0 to 1, e.g. an AnalyserNode's frequency bins. It replaces the drawn hills. */
  levels?: readonly number[];
  /** Turn it off while nobody speaks: the hills sink to a line of dots and it stops drawing. Default true. */
  active?: boolean;
  /** Columns of dots (default 40). With `levels`, one per entry. */
  columns?: number;
  /** The tallest column, in dots (default 9). */
  rows?: number;
  /** A dot every 5, 7 and 10 px (default md). */
  size?: DotWaveformSize;
  /** Names it for screen readers, e.g. "Listening". Without it, it is decoration and stays hidden from them. */
  "aria-label"?: string;
}
```

### Types

```ts
export type DotWaveformSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/dot-waveform. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/dot-waveform.tsx`.
