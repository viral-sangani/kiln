# Voice orb

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

An animated orb for voice mode that shows whether the assistant is idle, listening, thinking or speaking.

```tsx
import { VoiceOrb } from "@kiln/ui/glass";
```

Search words: voice assistant, audio visualizer, voice mode, speaking indicator, siri orb, microphone level, blob.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { VoiceOrb, type VoiceOrbState } from "@kiln/ui/glass";
import { useAnimationFrame, useMotionValue } from "motion/react";

/* Voice orb: the four states of a voice assistant. The level here comes from a pretend voice; in an app it comes from
   the microphone or the reply's audio, as a number, a MotionValue or an AnalyserNode. */
const ORB_STATES: { state: VoiceOrbState; label: string }[] = [
  { state: "idle", label: "Idle" },
  { state: "listening", label: "Listening" },
  { state: "thinking", label: "Thinking" },
  { state: "speaking", label: "Speaking" },
];

export default function VoiceOrbDemo() {
  const [state, setState] = useState<VoiceOrbState>("listening");
  const level = useMotionValue(0);
  // A pretend voice: syllables that rise and fall, with short pauses between phrases.
  useAnimationFrame((ms) => {
    const t = ms / 1000;
    const voiced = state === "listening" || state === "speaking";
    const syllables = Math.max(0, Math.sin(t * 9) * 0.55 + Math.sin(t * 3.7) * 0.45);
    const phrase = Math.sin(t * 1.3) > -0.5 ? 1 : 0.08;
    level.set(voiced ? syllables * phrase * (state === "speaking" ? 0.95 : 0.7) : 0);
  });
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <VoiceOrb state={state} level={level} showLabel />
      <div role="group" aria-label="Voice state" className="flex flex-wrap justify-center gap-2">
        {ORB_STATES.map((s) => (
          <Button key={s.state} size="sm" variant={state === s.state ? "secondary" : "ghost"} aria-pressed={state === s.state} onClick={() => setState(s.state)}>
            {s.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
```

## API

### VoiceOrb

`VoiceOrb(props: VoiceOrbProps)`. Defaults: `state = "idle"`, `level = 0`, `analyser = null`, `size = 160`, `showLabel = false`, `label = "Voice assistant"`, `className = ""`.

```ts
export interface VoiceOrbProps extends Omit<ComponentProps<"div">, "children"> {
  /** What voice mode is doing: waiting, hearing the person, working out a reply, or talking. */
  state?: VoiceOrbState;
  /** The audio level, 0 to 1, e.g. the microphone's while listening and the reply's while speaking. A MotionValue updates without re-rendering. */
  level?: number | MotionValue<number>;
  /** An AnalyserNode you own; the orb reads its level each frame instead of `level`. It never opens a microphone itself. */
  analyser?: AnalyserNode | null;
  /** Width and height in px, e.g. 160. */
  size?: number;
  /** Show the state under the orb as text. Screen readers get it either way. */
  showLabel?: boolean;
  /** Who the orb is, read before the state, e.g. "Voice assistant". */
  label?: string;
  /** The state words, e.g. `{ thinking: "Working on it" }`. English by default. */
  stateLabels?: Partial<Record<VoiceOrbState, string>>;
}
```

### Types

```ts
export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/voice-orb.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-chat/voice-orb` in the playground.
