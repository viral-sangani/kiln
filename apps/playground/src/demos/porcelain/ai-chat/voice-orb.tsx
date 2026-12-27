"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { VoiceOrb, type VoiceOrbState } from "@kiln/ui/porcelain";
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
