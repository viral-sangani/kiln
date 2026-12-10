import { Button, GenerationProgress, type GenerationStatus } from "@kiln/ui/porcelain";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Message, type MessageFrom } from "@kiln/ui/porcelain";
import { MessageList } from "@kiln/ui/porcelain";
import { PromptInput, PromptInputModelPicker, type PromptInputModel, type PromptInputStatus } from "@kiln/ui/porcelain";
import { Reasoning, type ReasoningStatus } from "@kiln/ui/porcelain";
import { StreamingResponse, type StreamingResponseStatus } from "@kiln/ui/porcelain";
import { Brain, MessageSquarePlus, Play, Square } from "lucide-react";
import { useEffect, useRef } from "react";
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
import { useAnimationFrame, useMotionValue } from "motion/react";
import { useId } from "react";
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

/* Streaming: a scripted stream that plays a reply in a few characters at a time, the way a model sends it. Used by the
   Streaming response and Message list demos; in an app, the text and status come from your chat hook instead. */

function useScriptedStream(initial = "") {
  const [state, setState] = useState<{ text: string; status: StreamingResponseStatus }>({ text: initial, status: "done" });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const play = (full: string) => {
    window.clearInterval(timer.current);
    let at = 0;
    setState({ text: "", status: "streaming" });
    timer.current = window.setInterval(() => {
      at = Math.min(full.length, at + 3 + Math.floor(Math.random() * 6));
      setState({ text: full.slice(0, at), status: at >= full.length ? "done" : "streaming" });
      if (at >= full.length) window.clearInterval(timer.current);
    }, 45);
  };
  const stop = () => {
    window.clearInterval(timer.current);
    setState((s) => (s.status === "streaming" ? { ...s, status: "stopped" } : s));
  };
  return { ...state, play, stop };
}

/* Prompt input: send something (Enter), attach a file (paperclip, paste or drop), pick a model. Sending starts a pretend
   reply for three seconds, so Send turns into Stop. */

const MODELS: PromptInputModel[] = [
  { value: "swift", label: "Swift", description: "Fast answers for everyday questions" },
  { value: "deep", label: "Deep", description: "Slower; reasons through hard problems" },
  { value: "vision", label: "Vision", description: "Reads screenshots and scanned files", disabled: true },
];

function PromptInputDemo() {
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const [model, setModel] = useState("swift");
  const [sent, setSent] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <PromptInput
        placeholder="Ask about your workspace…"
        status={status}
        accept="image/*,.pdf,.csv,.txt"
        defaultAttachments={[{ id: "brief", name: "launch-brief.pdf", size: 248_000, type: "application/pdf" }]}
        hint={(text) => (text ? `≈ ${Math.ceil(text.length / 4)} tokens` : null)}
        toolbar={<PromptInputModelPicker models={MODELS} value={model} onValueChange={setModel} />}
        onSubmit={(text, files) => {
          setSent(`${text || "Files only"}${files.length ? ` · ${files.length} ${files.length === 1 ? "file" : "files"}` : ""}`);
          setStatus("streaming");
          timer.current = window.setTimeout(() => setStatus("ready"), 3000);
        }}
        onStop={() => {
          window.clearTimeout(timer.current);
          setStatus("ready");
        }}
      />
      <p className="min-h-4 truncate px-1 text-caption leading-4 text-ink-muted">{sent ? `Sent to ${MODELS.find((m) => m.value === model)?.label}: ${sent}` : "Enter sends · Shift+Enter adds a line"}</p>
    </div>
  );
}

/* Message: a short exchange with a teammate's file, a reply with its actions, and a reply that failed. Retry brings it
   back; Regenerate swaps in another wording. */

const QUESTION = "Which plans had the most cancellations last quarter?";
const ANSWERS = [
  "**Starter** had the most: 41 of the 63 cancellations, mostly in the first month.\n\n- Team: 17\n- Business: 5\n\nMost Starter cancellations name *price* as the reason.",
  "Starter leads with **41** cancellations (65%). Team follows with 17 and Business with 5. Two thirds of the Starter ones came in the first 30 days.",
];
const FOLLOW_UP = "Can you split Starter by signup month?";
const SPLIT = "Sure. Starter cancellations by signup month:\n\n1. July: 9\n2. August: 14\n3. September: 18\n\nSeptember's spike lines up with the trial change on `2026-09-02`.";

function MessageDemo() {
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(true);
  const answer = ANSWERS[version % ANSWERS.length];
  return (
    <div className="flex w-full max-w-xl flex-col gap-6 rounded-panel bg-panel p-5 shadow-resting">
      <Message
        from="user"
        name="Ada"
        time="10:42 AM"
        attachments={[{ name: "q3-cancellations.csv", size: 184_000, type: "text/csv" }]}
        copyText={QUESTION}
        onEdit={() => {
          /* Put the text back in your prompt input. */
        }}
      >
        {QUESTION}
      </Message>
      <Message
        from="assistant"
        name="Kiln assistant"
        time="10:42 AM"
        copyText={answer}
        onRegenerate={() => setVersion((v) => v + 1)}
        defaultFeedback="up"
        actionsVisibility="always"
      >
        <StreamingResponse text={answer} />
      </Message>
      <Message from="user" name="Ada" time="10:44 AM" copyText={FOLLOW_UP}>
        {FOLLOW_UP}
      </Message>
      <Message
        from="assistant"
        name="Kiln assistant"
        time="10:44 AM"
        error={failed ? "The reply was cut off. Your question is saved." : undefined}
        onRetry={() => setFailed(false)}
        copyText={failed ? undefined : SPLIT}
        onFeedbackChange={() => {}}
      >
        {failed ? null : <StreamingResponse text={SPLIT} />}
      </Message>
    </div>
  );
}

/* Message list: a support thread in a short box. Stream a reply and it stays in view; scroll up while it streams and
   the list lets go, with a Jump to latest button that counts new replies. Scroll to the top to load older messages. */

interface ThreadRow {
  id: string;
  from: MessageFrom;
  text: string;
  time: string;
}

const THREAD: ThreadRow[] = [
  { id: "t1", from: "user", text: "Our invoices show the old company address. Where do I change it?", time: "9:02 AM" },
  { id: "t2", from: "assistant", text: "Go to **Settings → Billing → Company details**, edit the address and save. New invoices use it straight away.", time: "9:02 AM" },
  { id: "t3", from: "user", text: "Done. Can the last three invoices be reissued too?", time: "9:05 AM" },
  { id: "t4", from: "assistant", text: "Yes. Open each invoice and choose **Reissue**. The number stays the same and the PDF updates.", time: "9:05 AM" },
];
const OLDER_THREAD: ThreadRow[] = [
  { id: "o1", from: "user", text: "Hi! Quick billing question.", time: "8:58 AM" },
  { id: "o2", from: "assistant", text: "Of course. What do you need?", time: "8:58 AM" },
];
const LIVE_REPLY =
  "One more thing: reissued invoices are emailed to your billing contact automatically.\n\n- The email comes from `billing@example.com`\n- Your accountant gets a copy if they're on the invoice\n- Paid invoices keep their paid status\n\nLet me know if anything looks off.";

function MessageListDemo() {
  const [rows, setRows] = useState<ThreadRow[]>(THREAD);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [liveId, setLiveId] = useState<string | null>(null);
  const reply = useScriptedStream();
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const loadOlder = () => {
    if (loadingOlder || rows[0]?.id === OLDER_THREAD[0].id) return;
    setLoadingOlder(true);
    timer.current = window.setTimeout(() => {
      setRows((r) => [...OLDER_THREAD, ...r]);
      setLoadingOlder(false);
    }, 900);
  };
  const streamReply = () => {
    const id = `r${rows.length + 1}`;
    setRows((r) => [...r, { id, from: "assistant", text: LIVE_REPLY, time: "9:06 AM" }]);
    setLiveId(id);
    reply.play(LIVE_REPLY);
  };
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-3">
      <div className="h-80 w-full overflow-hidden rounded-panel bg-panel shadow-resting">
        <MessageList className="h-full" label="Support conversation" busy={reply.status === "streaming"} onReachTop={loadOlder} loadingOlder={loadingOlder}>
          {rows.map((row) => (
            <Message key={row.id} from={row.from} time={row.time} avatar={row.from === "user" ? false : undefined}>
              {row.from === "user" ? row.text : <StreamingResponse text={row.id === liveId ? reply.text : row.text} status={row.id === liveId ? reply.status : "done"} />}
            </Message>
          ))}
        </MessageList>
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<MessageSquarePlus />} disabled={reply.status === "streaming"} onClick={streamReply}>
        Stream a reply
      </Button>
    </div>
  );
}

/* Streaming response: a reply with a numbered list, bold and inline code streams in behind a caret. Stop cuts it short. */

const KEY_ROTATION = `Here's how to rotate an API key without downtime:

1. Create a second key in **Settings → API keys**.
2. Deploy it next to the old one, for example as \`API_KEY_NEXT\`.
3. Switch traffic over, then revoke the old key.

Requests signed with the old key keep working until you revoke it, so there is no gap.`;

function StreamingResponseDemo() {
  const reply = useScriptedStream(KEY_ROTATION);
  const streaming = reply.status === "streaming";
  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-4">
      <div className="min-h-[248px] w-full rounded-panel bg-panel p-5 shadow-resting">
        <StreamingResponse text={reply.text} status={reply.status} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="secondary" leadingIcon={<Play />} disabled={streaming} onClick={() => reply.play(KEY_ROTATION)}>
          Stream it
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={<Square />} disabled={!streaming} onClick={reply.stop}>
          Stop
        </Button>
      </div>
    </div>
  );
}

/* Reasoning: the model's working, folded under "Thought for 12 s". Think again runs it for a few seconds: the label
   shimmers, then it times itself. */

const PLAN_REASONING = [
  "They need 12 seats and want the cheapest plan that covers them.",
  "Team is $8 a seat, so 12 seats come to $96 a month.",
  "Business starts at $180 with 25 seats, more than they need.",
  "Team fits, unless they need single sign-on, which only Business has.",
].join("\n");

function ReasoningDemo() {
  const [status, setStatus] = useState<ReasoningStatus>("done");
  const [duration, setDuration] = useState<number | undefined>(12);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const think = () => {
    setDuration(undefined);
    setStatus("thinking");
    timer.current = window.setTimeout(() => setStatus("done"), 2600);
  };
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <Reasoning status={status} duration={duration} defaultOpen>
          {PLAN_REASONING}
        </Reasoning>
        <p className="mt-3 text-body leading-6 text-ink">The Team plan fits best: 12 seats come to $96 a month.</p>
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Brain />} disabled={status === "thinking"} onClick={think}>
        Think again
      </Button>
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
    slug: "prompt-input",
    name: "Prompt input",
    category: "ai-chat",
    origin: "ported",
    summary: "The message box of an AI chat: it grows with the text, sends on Enter, takes files as chips, and turns Send into Stop while a reply streams.",
    keywords: ["chat input", "composer", "message box", "prompt box", "AI input", "send button", "attachments", "model picker", "PromptInput", "chat textarea"],
    span: "wide",
    render: () => <PromptInputDemo />,
  },
  {
    slug: "message",
    name: "Message",
    category: "ai-chat",
    origin: "ported",
    summary: "One chat message: a bubble for the person, flowing text for the assistant, with avatar, name, time, attachments, actions and an error state.",
    keywords: ["chat bubble", "chat message", "assistant reply", "message actions", "copy regenerate", "thumbs up", "feedback", "conversation turn"],
    span: "wide",
    render: () => <MessageDemo />,
  },
  {
    slug: "message-list",
    name: "Message list",
    category: "ai-chat",
    origin: "ported",
    summary: "The scrolling conversation: it follows a streaming reply, lets go when you scroll up, offers Jump to latest with a count, and holds its place when older messages load.",
    keywords: ["chat scroll", "stick to bottom", "auto scroll", "conversation log", "message scroller", "jump to latest", "infinite scroll", "chat thread"],
    span: "wide",
    render: () => <MessageListDemo />,
  },
  {
    slug: "streaming-response",
    name: "Streaming response",
    category: "ai-chat",
    origin: "ported",
    summary: "An AI reply that streams in behind a caret, reading paragraphs, lists and inline code safely while they are half written.",
    keywords: ["streaming text", "typewriter", "LLM output", "markdown response", "assistant answer", "token stream", "caret", "stop generating"],
    render: () => <StreamingResponseDemo />,
  },
  {
    slug: "reasoning",
    name: "Reasoning",
    category: "ai-chat",
    origin: "ported",
    summary: "A fold for a model's reasoning: \u201cThinking…\u201d with a shimmer while it works, then \u201cThought for 12 s\u201d with the steps inside.",
    keywords: ["thinking", "chain of thought", "reasoning trace", "thought process", "collapsible", "disclosure", "shimmer", "AI thinking indicator"],
    render: () => <ReasoningDemo />,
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
