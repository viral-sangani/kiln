# Audio player

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

Plays recordings like talks, calls and voice notes, with a waveform you can click or drag to seek.

```tsx
import { AudioPlayer } from "@kilnui/react/glass";
```

Search words: audio, waveform, voice note, call recording, media player, playback, seek.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AudioPlayer, type AudioPlayerActions } from "@kilnui/react/glass";
import { Sprout } from "lucide-react";
import { useRef, useState } from "react";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

// ─── Audio player ───────────────────────────────────────────────────────────────────────────────
/** 4:12 */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const TALK_TRANSCRIPT = [
  { at: 0, speaker: "Hanne", text: "Tomatoes are the easy one to start with: they pollinate themselves, so the seed comes true." },
  { at: 38, speaker: "Hanne", text: "Pick the best fruit from your best plant, and let it go a little past ripe." },
  { at: 84, speaker: "Teodor", text: "Do I scoop the seeds straight onto a paper towel?" },
  { at: 101, speaker: "Hanne", text: "Into a jar with some water first. Three days of fermenting strips the gel coat off." },
  { at: 163, speaker: "Hanne", text: "Rinse, dry them on a plate for a week, then label the envelope with the variety and the year." },
  { at: 219, speaker: "Teodor", text: "And they keep for how long?" },
  { at: 226, speaker: "Hanne", text: "Four years at least, somewhere cool and dark. Bring us some back for the library." },
];

export default function AudioPlayerDemo() {
  const player = useRef<AudioPlayerActions>(null);
  const [second, setSecond] = useState(0);
  const [transcript, setTranscript] = useState(false);
  // The line being spoken: the last one that starts at or before the playhead.
  const current = TALK_TRANSCRIPT.reduce((found, line, i) => (line.at <= second ? i : found), 0);

  return (
    <div className="flex w-full flex-col gap-4">
      {/* No `src`: the player runs on its own clock for `duration` seconds, so the demo needs no audio file. */}
      <AudioPlayer
        actionsRef={player}
        title="Saving tomato seed, with Hanne Lindqvist"
        meta="Seed library talk · 4:12"
        icon={<Sprout strokeWidth={1.5} />}
        duration={252}
        onTimeUpdate={setSecond}
        onTranscript={() => setTranscript((open) => !open)}
        labels={{ transcript: transcript ? "Hide transcript" : "View transcript" }}
      />
      {transcript && (
        <ol aria-label="Transcript" className="flex w-full flex-col gap-0.5 rounded-panel bg-panel p-2 shadow-resting">
          {TALK_TRANSCRIPT.map((line, i) => (
            <li key={line.at}>
              <button
                type="button"
                aria-current={i === current ? "true" : undefined}
                onClick={() => player.current?.seek(line.at)}
                className={`flex w-full items-start gap-3 rounded-control-sm px-2 py-1.5 text-start transition-colors hover:bg-inset ${i === current ? "bg-inset" : ""} ${focusRing}`}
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
          <span className="font-medium text-ink">Jun Matsuda</span> · Propagation house
        </p>
        <AudioPlayer layout="compact" duration={23} aria-label="Voice note from Jun Matsuda" />
      </div>
    </div>
  );
}
```

## API

### AudioPlayer

A player for short recordings: voice notes, calls and AI voice replies. Click or drag the
waveform to seek; the played part fills in as it plays.

`AudioPlayer(props: AudioPlayerProps)`. Defaults: `layout = "card"`, `duration = 60`, `defaultPlaying = false`, `defaultTime = 0`, `defaultSpeed = 1`, `speeds = [1, 1.5, 2]`, `skip = 10`, `loading = false`, `disabled = false`, `className = ""`.

```ts
export interface AudioPlayerProps extends Omit<ComponentProps<"div">, "children" | "title" | "onTimeUpdate"> {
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
  /** Every word the player writes; `{time}`, `{total}`, `{speed}` and `{seconds}` are filled in. */
  labels?: Partial<AudioPlayerLabels>;
  disabled?: boolean;
  /** Play, pause, toggle and seek from your own code, e.g. `const player = useRef<AudioPlayerActions>(null)`. */
  actionsRef?: Ref<AudioPlayerActions>;
  /** The player's name for assistive tech. Defaults to the title when it is text. */
  "aria-label"?: string;
}
```

### Also exported

```ts
/** The player's own words, in English. */
const audioPlayerLabels: AudioPlayerLabels // 18 keys
```

### Types

```ts
export type AudioPlayerLayout = "compact" | "card";

export interface AudioPlayerActions {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** Jumps to a time in seconds (it eases there while paused). */
  seek: (seconds: number) => void;
}

/** Every word AudioPlayer writes itself. `{time}`, `{total}`, `{speed}` and `{seconds}` are filled in. */
export interface AudioPlayerLabels {
  /** "Play" */
  play: string;
  /** "Pause" */
  pause: string;
  /** "Retry loading the audio": the retry button's name. */
  retry: string;
  /** "Retry": the retry button's text. */
  retryButton: string;
  /** "Seek": the waveform slider's name. */
  seek: string;
  /** "{time} of {total}": the slider's spoken value. */
  position: string;
  /** "Playback speed {speed}×" */
  speed: string;
  /** "Speed {speed}×": announced when the speed changes. */
  speedChanged: string;
  /** "Back {seconds} seconds" */
  back: string;
  /** "Forward {seconds} seconds" */
  forward: string;
  /** "View transcript" */
  transcript: string;
  /** "Playing": announced. */
  playing: string;
  /** "Paused": announced. */
  paused: string;
  /** "Finished": announced. */
  finished: string;
  /** "Loading audio" */
  loading: string;
  /** "Couldn’t load audio" */
  failed: string;
  /** "Audio player": the player's name when it has no `aria-label` and its title is not text. */
  player: string;
  /** "Recording length {time}": the transcript row's description. */
  length: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/audio-player. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/audio-player.tsx`.
