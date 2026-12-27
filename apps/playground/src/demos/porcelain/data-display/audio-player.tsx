"use client";

import { AudioPlayer, type AudioPlayerActions } from "@kilnui/react/porcelain";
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
