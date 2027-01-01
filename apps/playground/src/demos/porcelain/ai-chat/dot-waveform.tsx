"use client";

import { useReduceMotion } from "@kilnui/react";
import { Button, DotWaveform } from "@kilnui/react/porcelain";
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
