import { Button, GenerationProgress, type GenerationStatus } from "@kiln/ui/porcelain";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  Citations,
  CitationsMarker,
  ContextMeter,
  VoiceOrb,
  type CitationsSource,
  type ContextMeterSegment,
  type ContextMeterVariant,
  type VoiceOrbState,
} from "@kiln/ui/porcelain";
import { MessageSquarePlus } from "lucide-react";
import { useAnimationFrame, useMotionValue } from "motion/react";
import { useEffect, useId } from "react";
import type { Demo } from "../types";

/* Generation progress: one scripted run of an AI writing release notes. The buttons step it along (or make it fail);
   the card's own Cancel, Retry and Start again buttons work too. */

const RELEASE_NOTES = [
  "Release 2.8 brings offline drafts, faster search and a cleaner share sheet.",
  "Offline drafts: anything you write without a connection syncs the moment you are back online.",
  "Faster search: results appear as you type, even in workspaces with thousands of pages.",
  "Share sheet: invite people, copy a link or export a PDF from one place.",
].join("\n");

/** The first `share` of the notes, cut back to the last whole word. */
const draft = (share: number) => {
  if (share >= 1) return RELEASE_NOTES;
  const cut = RELEASE_NOTES.slice(0, Math.round(RELEASE_NOTES.length * share));
  return cut.slice(0, Math.max(0, cut.search(/\s\S*$/))).trimEnd();
};

interface Step {
  status: Extract<GenerationStatus, "queued" | "generating" | "done">;
  stage: number;
  progress: number;
  /** How much of the notes is written. */
  share: number;
  tokens: number;
  eta?: number;
  elapsed: number;
}

const RUN: Step[] = [
  { status: "queued", stage: 0, progress: 0, share: 0, tokens: 0, elapsed: 0 },
  { status: "generating", stage: 0, progress: 0.08, share: 0, tokens: 24, eta: 26, elapsed: 2 },
  { status: "generating", stage: 1, progress: 0.4, share: 0.42, tokens: 286, eta: 15, elapsed: 9 },
  { status: "generating", stage: 2, progress: 0.72, share: 0.84, tokens: 571, eta: 7, elapsed: 16 },
  { status: "generating", stage: 3, progress: 0.94, share: 1, tokens: 702, eta: 2, elapsed: 21 },
  { status: "done", stage: 3, progress: 1, share: 1, tokens: 718, elapsed: 23 },
];

function GenerationProgressDemo() {
  const [at, setAt] = useState(2);
  // A failure or a cancel stops the run where it is.
  const [stopped, setStopped] = useState<"failed" | "canceled" | null>(null);
  const step = RUN[at];
  const status: GenerationStatus = stopped ?? step.status;
  const last = at === RUN.length - 1;
  const restart = () => {
    setStopped(null);
    setAt(1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <GenerationProgress
        title="Writing release notes"
        doneTitle="Release notes ready"
        status={status}
        stage={step.stage}
        progress={step.progress}
        output={draft(step.share)}
        tokens={step.tokens}
        eta={step.eta}
        elapsed={step.elapsed}
        queuePosition={2}
        error="The model stopped responding. The draft so far is saved."
        onCancel={() => setStopped("canceled")}
        onRetry={restart}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={stopped !== null}
          trailingIcon={last ? undefined : <ArrowRight />}
          leadingIcon={last ? <RotateCcw /> : undefined}
          onClick={() => setAt(last ? 0 : at + 1)}
        >
          {last ? "Run again" : "Next step"}
        </Button>
        <Button size="sm" variant="ghost" disabled={status !== "generating"} onClick={() => setStopped("failed")}>
          Make it fail
        </Button>
      </div>
    </div>
  );
}

/* Citations: an answer with numbered sources. Hover or focus a marker to preview its source; following one opens the
   list below and lights up that source. */

const HEAT_PUMP_SOURCES: CitationsSource[] = [
  {
    id: "cold",
    title: "How heat pumps cope with cold winters",
    url: "https://homeenergy.example/heat-pumps/cold-climates",
    excerpt: "Cold-climate models keep most of their output down to −15 °C, though they draw more power as the air gets colder.",
  },
  {
    id: "backup",
    title: "Backup heat: when it switches on and why",
    url: "https://northbuild.example/guides/backup-heat",
    excerpt: "Most systems bring in a resistance heater below about −25 °C, or when the house falls behind its set point.",
  },
  {
    id: "sealing",
    title: "Seal the drafts before you change the heating",
    url: "https://retrofit-notes.example/air-sealing",
    excerpt: "Sealing gaps around windows and the attic hatch cut backup heating hours by a third in our test homes.",
  },
];

function CitationsDemo() {
  // The markers link to rows in the list, so the two share an id prefix.
  const prefix = useId();
  const [cold, backup, sealing] = HEAT_PUMP_SOURCES;
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <p className="text-body leading-6 text-ink">
        Yes. A heat pump keeps a home warm at −15 °C, though it uses more power as the air gets colder.
        <CitationsMarker index={1} source={cold} idPrefix={prefix} /> Most models switch on a backup heater below about −25 °C,
        <CitationsMarker index={2} source={backup} idPrefix={prefix} /> and sealing drafts first means that happens less often.
        <CitationsMarker index={3} source={sealing} idPrefix={prefix} />
      </p>
      <Citations sources={HEAT_PUMP_SOURCES} idPrefix={prefix} />
    </div>
  );
}

/* Context meter: how full a chat's context window is. Add replies to fill it; near the limit it warns and offers to
   compact the conversation into a summary. Hover or focus the meter for the breakdown. */

const CONTEXT_LIMIT = 200_000;
const FIXED_CONTEXT: ContextMeterSegment[] = [
  { key: "system", label: "System prompt", tokens: 3_200 },
  { key: "tools", label: "Tool definitions", tokens: 11_800 },
  { key: "files", label: "Attached files", tokens: 46_500 },
];
const ROOM_FOR_MESSAGES = CONTEXT_LIMIT - FIXED_CONTEXT.reduce((sum, s) => sum + s.tokens, 0);

function ContextMeterDemo() {
  const [variant, setVariant] = useState<ContextMeterVariant>("ring");
  const [messages, setMessages] = useState(62_400);
  const [compacting, setCompacting] = useState(false);
  // Compacting swaps the conversation for a short summary.
  useEffect(() => {
    if (!compacting) return;
    const timer = setTimeout(() => {
      setMessages(7_900);
      setCompacting(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, [compacting]);
  const segments = [...FIXED_CONTEXT, { key: "messages", label: "Messages", tokens: messages }];
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <ContextMeter variant={variant} segments={segments} limit={CONTEXT_LIMIT} compacting={compacting} onCompact={() => setCompacting(true)} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          leadingIcon={<MessageSquarePlus />}
          disabled={compacting}
          onClick={() => setMessages((m) => Math.min(m + 24_000, ROOM_FOR_MESSAGES - 1_500))}
        >
          Add a long reply
        </Button>
        {(["ring", "bar"] as const).map((v) => (
          <Button key={v} size="sm" variant={variant === v ? "secondary" : "ghost"} aria-pressed={variant === v} onClick={() => setVariant(v)}>
            {v === "ring" ? "Ring" : "Bar"}
          </Button>
        ))}
      </div>
    </div>
  );
}

/* Voice orb: the four states of a voice assistant. The level here comes from a pretend voice; in an app it comes from
   the microphone or the reply's audio, as a number, a MotionValue or an AnalyserNode. */

const ORB_STATES: { state: VoiceOrbState; label: string }[] = [
  { state: "idle", label: "Idle" },
  { state: "listening", label: "Listening" },
  { state: "thinking", label: "Thinking" },
  { state: "speaking", label: "Speaking" },
];

function VoiceOrbDemo() {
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

export const aiChatDemos: Demo[] = [
  {
    slug: "generation-progress",
    name: "Generation progress",
    category: "ai-chat",
    origin: "ported",
    summary: "A status card for a long AI job: its place in the queue, the stages, live output, then the result.",
    keywords: ["AI job status", "streaming output", "progress", "queue position", "stages", "LLM generation", "long-running task"],
    span: "wide",
    render: () => <GenerationProgressDemo />,
  },
  {
    slug: "citations",
    name: "Citations",
    category: "ai-chat",
    origin: "ported",
    summary: "Numbered source markers for an AI answer that preview their source, with the list of sources underneath.",
    keywords: ["sources", "references", "footnotes", "inline citation", "grounding", "attribution", "link preview", "RAG"],
    span: "wide",
    render: () => <CitationsDemo />,
  },
  {
    slug: "context-meter",
    name: "Context meter",
    category: "ai-chat",
    origin: "ported",
    summary: "Shows how full an AI chat's context window is, what fills it, and warns with an offer to compact near the limit.",
    keywords: ["token usage", "context window", "token counter", "usage ring", "context limit", "compact conversation", "LLM tokens"],
    render: () => <ContextMeterDemo />,
  },
  {
    slug: "voice-orb",
    name: "Voice orb",
    category: "ai-chat",
    origin: "ported",
    summary: "An animated orb for voice mode that shows whether the assistant is idle, listening, thinking or speaking.",
    keywords: ["voice assistant", "audio visualizer", "voice mode", "speaking indicator", "siri orb", "microphone level", "blob"],
    render: () => <VoiceOrbDemo />,
  },
];
