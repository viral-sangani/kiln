/* The same scene as Kiln's audio-player demo, built from the UI Stacks original. */
import { AudioPlayer, type AudioPlayerHandle } from "../components/data-display/audio-player";
import { Phone } from "lucide-react";
import { useRef, useState } from "react";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-select";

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
        <ol aria-label="Transcript" className="flex w-full flex-col gap-0.5 rounded-[20px] bg-surface p-2 shadow-[var(--shadow-card)]">
          {CALL_TRANSCRIPT.map((line, i) => (
            <li key={line.at}>
              <button
                type="button"
                aria-current={i === current ? "true" : undefined}
                onClick={() => player.current?.seek(line.at)}
                className={`flex w-full items-start gap-3 rounded-[12px] px-2 py-1.5 text-left transition-colors hover:bg-subtle ${i === current ? "bg-subtle" : ""} ${focusRing}`}
              >
                <span className="w-8 shrink-0 text-[12px] leading-5 tabular-nums text-fg-subtle">{clock(line.at)}</span>
                <span className={`text-[13px] leading-5 ${i === current ? "text-fg" : "text-fg-muted"}`}>
                  <span className="font-medium">{line.speaker}:</span> {line.text}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-col gap-1.5">
        <p className="px-1 text-[12px] leading-4 text-fg-muted">
          <span className="font-medium text-fg">Mara Okafor</span> · 9:41 AM
        </p>
        <AudioPlayer layout="compact" duration={23} aria-label="Voice note from Mara Okafor" />
      </div>
    </div>
  );
}
