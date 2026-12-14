# Voice note

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

A mic button that springs open into a recording bar with a timer, a live waveform, discard and send, and folds back into the mic when you finish.

```tsx
import { VoiceNote, voiceNoteLabels } from "@kiln/ui/glass";
```

Search words: voice recorder, audio message, record button, voice input, dictation, push to talk, waveform recorder, whatsapp voice note.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { VoiceNote } from "@kiln/ui/glass";
import { Sparkles } from "lucide-react";
import { useState } from "react";

export default function VoiceNoteDemo() {
  const [sent, setSent] = useState<number[]>([]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul aria-label="Sent voice notes" className="flex min-h-10 flex-col items-end gap-1.5">
        {sent.map((ms, i) => (
          <li key={i} className="flex items-center gap-2 rounded-full bg-tint px-3 py-1.5 text-label text-ink">
            <Sparkles aria-hidden size={14} className="text-ink-muted" />
            Voice note · {Math.floor(ms / 60000)}:{String(Math.floor(ms / 1000) % 60).padStart(2, "0")}
          </li>
        ))}
      </ul>
      <VoiceNote maxDuration={60} onSend={(ms) => setSent((list) => [...list.slice(-2), ms])} />
    </div>
  );
}
```

## API

### VoiceNote

A mic button that opens into a recording bar: discard, a timer, a live waveform and send. The bar springs out of the
mic to both sides and folds back into it on send or discard, where the mic briefly shows a check. Recording itself
is yours: start it in `onRecordStart` and pass the input level in, so the waveform moves with the voice.

`VoiceNote(props: VoiceNoteProps)`. Defaults: `disabled = false`, `className = ""`.

```ts
export interface VoiceNoteProps extends Omit<ComponentProps<"div">, "children" | "onSubmit"> {
  /** The live input level from 0 to 1 while recording, as a number or a MotionValue, e.g. from an AnalyserNode.
   *  Without it the waveform idles softly. */
  level?: number | MotionValue<number>;
  /** Called when recording starts. Start your recorder here: the component never opens the microphone. */
  onRecordStart?: () => void;
  /** Called when the recording is thrown away, from the discard button or Escape. Stop and drop your recorder. */
  onDiscard?: () => void;
  /** Called with the recording's length in ms when it is sent, e.g. `(ms) => upload(recorder.stop(), ms)`. */
  onSend?: (durationMs: number) => void;
  /** Stops and sends once the recording reaches this many seconds, e.g. 120 (default no limit). */
  maxDuration?: number;
  /** Blocks starting a recording. */
  disabled?: boolean;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<VoiceNoteLabels>;
}
```

### Also exported

```ts
/** Every string the voice note shows or announces. */
const voiceNoteLabels = {
  record: "Record voice note",
  send: "Send voice note",
  discard: "Discard recording",
  recording: "Recording",
  sent: "Voice note sent",
  discarded: "Recording discarded",
}
```

### Types

```ts
export type VoiceNoteLabels = typeof voiceNoteLabels;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/voice-note.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-chat/voice-note` in the playground.
