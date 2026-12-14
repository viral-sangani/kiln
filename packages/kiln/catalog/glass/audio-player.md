# Audio player

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

Plays short recordings like calls and voice notes, with a waveform you can click or drag to seek.

```tsx
import { AudioPlayer } from "@kiln/ui/glass";
```

Search words: audio, waveform, voice note, call recording, media player, playback, seek.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AudioPlayer, type AudioPlayerHandle } from "@kiln/ui/glass";
import { Phone } from "lucide-react";
import { useRef, useState } from "react";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

// ─── Audio player ───────────────────────────────────────────────────────────────────────────────
/** 4:12 */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const CALL_TRANSCRIPT = [
  { at: 0, speaker: "Rosa", text: "Thanks for making time. I’d like to settle the renewal before Friday." },
  { at: 41, speaker: "Ilan", text: "Sure. We’re at 42 seats now, up from 30 last year." },
  { at: 97, speaker: "Rosa", text: "Then the annual plan saves you about 18% against paying monthly." },
  { at: 168, speaker: "Ilan", text: "Send the quote over and I’ll get it signed this week." },
  { at: 226, speaker: "Rosa", text: "Done. You’ll have it within the hour." },
];

export default function AudioPlayerDemo() {
  const player = useRef<AudioPlayerHandle>(null);
  const [second, setSecond] = useState(0);
  const [transcript, setTranscript] = useState(false);
  // The line being spoken: the last one that starts at or before the playhead.
  const current = CALL_TRANSCRIPT.reduce((found, line, i) => (line.at <= second ? i : found), 0);

  return (
    <div className="flex w-full flex-col gap-4">
      {/* No `src`: the player runs on its own clock for `duration` seconds, so the demo needs no audio file. */}
      <AudioPlayer
        ref={player}
        title="Renewal call with Rosa Delgado"
        meta="Dec 8 · 4:12"
        icon={<Phone strokeWidth={1.5} />}
        duration={252}
        onTimeUpdate={setSecond}
        onTranscript={() => setTranscript((open) => !open)}
        transcriptLabel={transcript ? "Hide transcript" : "View transcript"}
      />
      {transcript && (
        <ol aria-label="Transcript" className="flex w-full flex-col gap-0.5 rounded-panel bg-panel p-2 shadow-resting">
          {CALL_TRANSCRIPT.map((line, i) => (
            <li key={line.at}>
              <button
                type="button"
                aria-current={i === current ? "true" : undefined}
                onClick={() => player.current?.seek(line.at)}
                className={`flex w-full items-start gap-3 rounded-control-sm px-2 py-1.5 text-left transition-colors hover:bg-inset ${i === current ? "bg-inset" : ""} ${focusRing}`}
              >
                <span className="w-8 shrink-0 text-caption leading-5 tabular-nums text-ink-faint">{clock(line.at)}</span>
                <span className={`text-label leading-5 ${i === current ? "text-ink" : "text-ink-muted"}`}>
                  <span className="font-medium">{line.speaker}:</span> {line.text}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-col gap-1.5">
        <p className="px-1 text-caption leading-4 text-ink-muted">
          <span className="font-medium text-ink">Mara Okafor</span> · 9:41 AM
        </p>
        <AudioPlayer layout="compact" duration={23} aria-label="Voice note from Mara Okafor" />
      </div>
    </div>
  );
}
```

## API

### AudioPlayer

A player for short recordings: voice notes, calls and AI voice replies. Click or drag the
waveform to seek; the played part fills in as it plays.

`AudioPlayer(props: AudioPlayerProps)`. Defaults: `layout = "card"`, `duration = 60`, `defaultPlaying = false`, `defaultTime = 0`, `defaultSpeed = 1`, `speeds = [1, 1.5, 2]`, `skip = 10`, `loading = false`, `transcriptLabel = "View transcript"`, `disabled = false`, `className = ""`.

```ts
export interface AudioPlayerProps {
  /** compact: a 48 px pill for message threads. card: title, skips, times and a transcript row (default). */
  layout?: AudioPlayerLayout;
  /** An audio file. Without one, a timer stands in for playback (previews, prototypes) and `duration` sets the length. */
  src?: string;
  /** Length in seconds, shown until the file's own length loads (default 60). */
  duration?: number;
  /** Bar heights from 0 to 1, e.g. from your own audio analysis; resampled to the width. Leave it out for a voice-like shape. */
  peaks?: number[];
  /** Card: the recording's name, e.g. "Call with Dana Whitfield". */
  title?: ReactNode;
  /** Card: the line under the title, e.g. "Zoom · Oct 21 · 4:12". */
  meta?: ReactNode;
  /** Card: a 16 px source logo before the meta line. */
  icon?: ReactNode;
  /** Card: the top-right slot, e.g. a More button. */
  actions?: ReactNode;
  playing?: boolean;
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Where playback starts, in seconds. */
  defaultTime?: number;
  /** The position in whole seconds, as it ticks and after every seek. */
  onTimeUpdate?: (seconds: number) => void;
  speed?: number;
  defaultSpeed?: number;
  onSpeedChange?: (speed: number) => void;
  /** The steps the speed chip cycles through (default 1, 1.5 and 2). */
  speeds?: number[];
  /** Seconds the skip buttons jump (default 10). */
  skip?: number;
  /** A spinner in the play button and dimmed controls. A file also sets it while it buffers. */
  loading?: boolean;
  /** true or a message: the error state with Retry. A file that fails to load sets it too. */
  error?: boolean | string;
  onRetry?: () => void;
  /** Card: adds the transcript row at the bottom. */
  onTranscript?: () => void;
  /** The transcript row's label (default "View transcript"). */
  transcriptLabel?: string;
  disabled?: boolean;
  ref?: Ref<AudioPlayerHandle>;
  /** The player's name for assistive tech. Defaults to the title when it is text. */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type AudioPlayerLayout = "compact" | "card";

export interface AudioPlayerHandle {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** Jumps to a time in seconds (it eases there while paused). */
  seek: (seconds: number) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/audio-player.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/audio-player` in the playground.
