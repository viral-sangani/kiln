/*!
 * Kiln · Porcelain · Generation progress
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/ai-chat/generation-progress.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: with reduced motion the header's buttons leave at once, like the output panel (accessibility fix: no stale
 * aria-controls). `AiSparkle`, the AI mark, is exported.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import { ChevronDown, CircleAlert, Copy, Check, RotateCw } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { fillLabel } from "../../../../core/controls.js";
import { springs } from "../../../../core/motion.js";

export type GenerationStatus = "queued" | "generating" | "done" | "failed" | "canceled";

export interface GenerationProgressProps extends Omit<ComponentProps<"section">, "children" | "title" | "onCopy" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** What is being made, e.g. "Writing release notes". */
  title: string;
  /** The title once it is done, e.g. "Release notes ready". Defaults to `title`. */
  doneTitle?: string;
  /** Where the job is: queued, generating, done, failed or canceled. */
  status: GenerationStatus;
  /** The stages on the rail. Default: Understanding, Drafting, Refining, Finishing. */
  stages?: string[];
  /** Index of the stage that is running now. */
  stage?: number;
  /** 0 to 1. The bar eases to it. */
  progress?: number;
  /** The output so far. The last lines show live under the bar; new words fade in. */
  output?: string;
  /** Tokens written so far; the count rolls. */
  tokens?: number;
  /** Seconds left, shown as "about 12s left". */
  eta?: number;
  /** Seconds since it started. Leave it out and the component keeps its own clock while generating. */
  elapsed?: number;
  /** Jobs ahead of this one while queued. */
  queuePosition?: number;
  /** Why it failed, shown with Retry. */
  error?: string;
  /** Whether the done summary shows the full output. */
  outputOpen?: boolean;
  /** Whether the done summary starts with the full output open (uncontrolled). */
  defaultOutputOpen?: boolean;
  /** Called when the full output opens or closes. */
  onOutputOpenChange?: (open: boolean) => void;
  /** Called by Cancel while it is queued or generating. */
  onCancel?: () => void;
  /** Retry after a failure, or Start again after a cancel. */
  onRetry?: () => void;
  /** Replace the built-in clipboard copy of the output. */
  onCopy?: (output: string) => void;
  /** The locale counts are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Replaces the words it writes and announces, e.g. `{ cancel: "Abbrechen" }`. `{stage}`, `{seconds}` and the rest are filled in. */
  labels?: Partial<GenerationProgressLabels>;
  className?: string;
}

/** Every word a GenerationProgress writes or announces. `{stage}`, `{count}`, `{seconds}`, `{time}`, `{title}` and `{error}` are filled in. */
export const generationProgressLabels = {
  stages: "Stages",
  queuedAhead: "Queued · {count} ahead of you",
  queuedSoon: "Queued · starting soon",
  working: "{stage} · about {seconds}s left",
  almostDone: "{stage} · almost done",
  /** `{stage}` comes in lower case here, as it sits mid-sentence. */
  stoppedAt: "Stopped while {stage}",
  /** `{stage}` comes in lower case here too. */
  canceledAt: "Canceled at {stage}",
  doneSaid: "{title}. Done in {time}.",
  failedSaid: "Failed: {error}",
  unknownError: "something went wrong",
  canceledSaid: "Canceled.",
  queuedSaid: "Queued.",
  elapsed: "Elapsed {time}",
  cancel: "Cancel",
  retry: "Retry",
  startAgain: "Start again",
  copy: "Copy output",
  copied: "Copied",
  show: "Show",
  hide: "Hide",
  output: "Output",
  /** The status line once done; `{time}` is the elapsed time. */
  doneIn: "Done in {time}",
  /** The tokens it wrote; `{count}` is the number. */
  tokens: "{count} tokens",
  /** How fast it wrote them; `{count}` is the number. */
  tokensPerSecond: "{count} tokens/s",
  /** Read after a stage that is finished. */
  stageDone: "done",
  /** Read after the stage that is running. */
  stageRunning: "running",
  /** Read after the stage it stopped at. */
  stageStopped: "stopped",
  /** Read after a stage still to come. */
  stageToDo: "to do",
};

export type GenerationProgressLabels = typeof generationProgressLabels;

const DEFAULT_STAGES = ["Understanding", "Drafting", "Refining", "Finishing"];
const spring = springs.glide;
const bouncy = { type: "spring", stiffness: 600, damping: 24 } as const;
const ease = [0.22, 1, 0.36, 1] as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const btn = `relative isolate inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-body font-medium transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:transition-opacity ${ring}`;
const secondary = `${btn} px-3.5 bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08]`;
const primary = `${btn} px-3.5 bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14]`;
const iconBtn = `${btn} w-9 bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08]`;
const aiText = "text-ai-ink";

const KEYFRAMES =
  "@keyframes gpshimmer{from{transform:translateX(-100%)}to{transform:translateX(250%)}}@keyframes gpqueue{from{transform:translateX(-110%)}to{transform:translateX(320%)}}@keyframes gpwiggle{0%,100%{transform:none}33%{transform:rotate(8deg) scale(1.05)}50%{transform:rotate(1deg) scale(1.08)}66%{transform:rotate(-6deg) scale(1.05)}}";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export interface AiSparkleProps extends Omit<ComponentProps<"svg">, "children"> {
  /** Width and height in px, e.g. 16 inside a 28 px avatar. Default 20. */
  size?: number;
  /** A text colour class for the mark, e.g. "text-ai-ink" on an `ai-wash` tile. Default "text-ai". */
  tone?: string;
  className?: string;
}

/** The AI mark: an outlined 4-point star, a small filled star and a dot. It is decorative (aria-hidden), so
 *  say in text what it marks. */
export function AiSparkle({ size = 20, className = "", tone = "text-ai", ...rest }: AiSparkleProps) {
  return (
    <svg {...rest} width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden className={`shrink-0 ${tone} ${className}`}>
      <path
        d="M8.88 4.824C9.432 8.426 11.509 10.502 15.111 11.054C11.509 11.606 9.432 13.683 8.88 17.285C8.328 13.683 6.252 11.606 2.65 11.054C6.252 10.502 8.328 8.426 8.88 4.824Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.633 2.036C15.866 3.401 16.665 4.2 18.03 4.432C16.665 4.664 15.866 5.463 15.633 6.828C15.401 5.463 14.602 4.664 13.237 4.432C14.602 4.2 15.401 3.401 15.633 2.036Z"
        fill="currentColor"
      />
      <circle cx="16.243" cy="14.366" r="0.915" fill="currentColor" />
    </svg>
  );
}

/** A number that rolls to its new value. */
function Roll({ value, reduce, format }: { value: number; reduce: boolean; format: (rounded: number) => string }) {
  const s = useSpring(value, { stiffness: 180, damping: 26 });
  const text = useTransform(s, (v) => format(Math.round(v)));
  useEffect(() => {
    if (reduce) s.jump(value);
    else s.set(value);
  }, [s, value, reduce]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** Text that cross-fades when its words change; a number in it (a count, the seconds left) changes in place. */
function Fade({ text, reduce, className = "" }: { text: string; reduce: boolean; className?: string }) {
  return (
    <span className={`relative inline-grid min-w-0 ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text.replace(/\d+/g, "#")}
          className="min-w-0 wrap-anywhere [grid-area:1/1]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(3px)" }}
          transition={{ duration: reduce ? 0 : 0.32, ease }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function DrawnCheck({ reduce, size = 16 }: { reduce: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="shrink-0">
      <motion.path
        d="M4.2 8.3 6.8 10.8 11.8 5.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.36, ease, delay: 0.08 }}
      />
    </svg>
  );
}

/** One token of the live tail: a word or a line break. */
const tokenize = (s: string) => s.match(/\n|[^\s]+/g) ?? [];

/** The last lines of the output, aligned to the bottom; new words fade in from a blur. */
function LiveTail({ output, reduce, muted }: { output: string; reduce: boolean; muted: boolean }) {
  const words = tokenize(output);
  const start = Math.max(0, words.length - 48);
  return (
    <div className="relative h-[66px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_45%)]" aria-hidden>
      <p className={`absolute inset-x-0 bottom-0 text-body leading-[22px] transition-colors duration-300 ${muted ? "text-ink-faint" : "text-ink-muted"}`}>
        {words.slice(start).map((w, i) =>
          w === "\n" ? (
            <br key={start + i} />
          ) : (
            <motion.span
              key={start + i}
              initial={reduce ? false : { opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.4, ease }}
            >
              {w}{" "}
            </motion.span>
          )
        )}
      </p>
    </div>
  );
}

/** Stages on a rail: done dots fill, the running one breathes, and a line fills up to it. */
function StageRail({ stages, stage, status, reduce, words }: { stages: string[]; stage: number; status: GenerationStatus; reduce: boolean; words: GenerationProgressLabels }) {
  const last = stages.length - 1;
  const at = status === "queued" ? -1 : Math.min(stage, last);
  // How far the filled line runs from the first dot's centre to dot i's centre: the first and last dots hug the ends,
  // the others sit in the middle of equal columns, so the line always meets the current dot.
  const reach = (i: number) => (i <= 0 ? "calc(0% - 0px)" : i >= last ? "calc(100% - 14px)" : `calc(${((i + 0.5) / stages.length) * 100}% - 7px)`);
  return (
    <div className="@container">
      <ol className="relative flex items-start justify-between" aria-label={words.stages}>
        {/* The rail runs between the first and last dot centres. */}
        <span className="absolute start-[7px] end-[7px] top-[6px] h-0.5 rounded-full bg-rail" aria-hidden />
        <motion.span
          className="absolute start-[7px] top-[6px] h-0.5 rounded-full bg-ai"
          initial={false}
          animate={{ width: reach(at) }}
          transition={reduce ? { duration: 0 } : { duration: 0.7, ease }}
          aria-hidden
        />
        {stages.map((s, i) => {
          const done = i < at || (status === "done" && i <= last);
          const running = i === at && status === "generating";
          const stopped = i === at && (status === "failed" || status === "canceled");
          return (
            <li
              key={s}
              className={`relative flex min-w-0 flex-1 flex-col gap-1.5 ${i === 0 ? "items-start" : i === last ? "items-end" : "items-center"}`}
              aria-current={running ? "step" : undefined}
            >
              <span className="relative grid size-3.5 place-items-center">
                {running && !reduce && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-ai/25"
                    animate={{ scale: [1, 2.1], opacity: [0.7, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                    aria-hidden
                  />
                )}
                <motion.span
                  className={`relative grid size-3.5 place-items-center rounded-full transition-colors duration-300 ${
                    done
                      ? "bg-ink text-on-contrast"
                      : running
                        ? "bg-ai"
                        : stopped
                          ? status === "failed"
                            ? "bg-critical"
                            : "bg-ink-faint"
                          : "bg-panel shadow-[inset_0_0_0_1.5px_var(--kiln-rail-strong)]"
                  }`}
                  initial={false}
                  animate={{ scale: running ? 1.12 : 1 }}
                  transition={bouncy}
                >
                  {done && <DrawnCheck reduce={reduce} size={12} />}
                </motion.span>
              </span>
              {/* Narrow cards keep only the dots; the running stage is named in the status line. */}
              <span
                className={`hidden max-w-full truncate text-caption leading-4 transition-colors duration-300 @[380px]:block ${
                  running ? `font-medium ${aiText}` : done ? "text-ink" : "text-ink-faint"
                }`}
              >
                {s}
              </span>
              <span className="sr-only">{done ? words.stageDone : running ? words.stageRunning : stopped ? words.stageStopped : words.stageToDo}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function GenerationProgress({
  title,
  doneTitle,
  status,
  stages = DEFAULT_STAGES,
  stage = 0,
  progress = 0,
  output = "",
  tokens,
  eta,
  elapsed: elapsedProp,
  queuePosition,
  error,
  outputOpen: openProp,
  defaultOutputOpen = false,
  onOutputOpenChange,
  onCancel,
  onRetry,
  onCopy,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: GenerationProgressProps) {
  const cardSkin = useSkin("card", "raised");
  const reduce = useReduceMotion();
  const words = { ...generationProgressLabels, ...labels };
  const percent = (n: number) => (n / 100).toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  const id = useId();
  const [innerOpen, setInnerOpen] = useState(defaultOutputOpen);
  const open = openProp ?? innerOpen;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setInnerOpen(v);
    onOutputOpenChange?.(v);
  };

  // Its own clock while generating, when no `elapsed` is given.
  const [ownElapsed, setOwnElapsed] = useState(0);
  const [wasQueued, setWasQueued] = useState(status === "queued");
  if ((status === "queued") !== wasQueued) {
    setWasQueued(status === "queued");
    if (status === "queued") setOwnElapsed(0);
  }
  useEffect(() => {
    if (elapsedProp !== undefined || status !== "generating") return;
    const t = window.setInterval(() => setOwnElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [elapsedProp, status]);
  const elapsed = elapsedProp ?? ownElapsed;

  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const copy = () => {
    if (onCopy) onCopy(output);
    else void navigator.clipboard?.writeText(output).catch(() => {});
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const last = stages.length - 1;
  const at = Math.min(Math.max(0, stage), last);
  const pct = status === "done" ? 1 : Math.min(1, Math.max(0, progress));
  const running = status === "generating" || status === "queued";
  const stageName = stages[at] ?? "";
  const lower = stageName.toLocaleLowerCase(locale);
  const line =
    status === "queued"
      ? queuePosition
        ? fillLabel(words.queuedAhead, { count: queuePosition })
        : words.queuedSoon
      : status === "generating"
        ? eta !== undefined && eta > 0
          ? fillLabel(words.working, { stage: stageName, seconds: Math.ceil(eta) })
          : fillLabel(words.almostDone, { stage: stageName })
        : status === "failed"
          ? fillLabel(words.stoppedAt, { stage: lower })
          : status === "canceled"
            ? fillLabel(words.canceledAt, { stage: lower })
            : "";
  const announce =
    status === "done"
      ? fillLabel(words.doneSaid, { title: doneTitle ?? title, time: clock(elapsed) })
      : status === "failed"
        ? fillLabel(words.failedSaid, { error: error ?? words.unknownError })
        : status === "canceled"
          ? words.canceledSaid
          : status === "queued"
            ? words.queuedSaid
            : `${stageName}.`;

  return (
    <motion.section
      {...cardSkin?.host}
      {...rest}
      layout={!reduce}
      transition={spring}
      aria-labelledby={`${id}-t`}
      className={`@container w-full max-w-[480px] overflow-hidden rounded-panel bg-panel shadow-resting ${className}`}
    >
      {cardSkin?.layer}
      <style>{KEYFRAMES}</style>
      <motion.div layout={!reduce ? "position" : false} className={`flex items-center gap-3 px-4 pt-4 @[400px]:px-5 @[400px]:pt-5 ${status === "done" && !(open && output) ? "pb-4 @[400px]:pb-5" : "pb-2"}`}>
        {/* The mark: a sparkle while working, a drawn check when done, the alert when it failed. */}
        <span
          className={`relative hidden size-10 shrink-0 place-items-center rounded-control-sm @[360px]:grid transition-colors duration-300 ${
            status === "done" ? "bg-positive-wash text-positive-ink" : status === "failed" ? "bg-critical-wash text-critical" : "bg-ai-wash"
          }`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={status === "done" ? "done" : status === "failed" ? "failed" : "ai"}
              className="grid"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
              transition={bouncy}
            >
              {status === "done" ? (
                <DrawnCheck reduce={reduce} size={20} />
              ) : status === "failed" ? (
                <CircleAlert size={20} strokeWidth={1.5} />
              ) : (
                <span className="grid" style={running && !reduce ? { animation: "gpwiggle 2.4s ease-in-out infinite" } : undefined}>
                  <AiSparkle size={20} tone={aiText} />
                </span>
              )}
            </motion.span>
          </AnimatePresence>
        </span>
        <div className="min-w-0 flex-1">
          <p id={`${id}-t`} className="flex min-w-0 text-body-lg font-medium leading-[22px] text-ink">
            <Fade text={status === "done" ? (doneTitle ?? title) : title} reduce={reduce} />
          </p>
          <p className="flex min-w-0 items-center gap-1.5 text-label leading-5 text-ink-muted">
            {status === "done" ? (
              <span className="min-w-0 wrap-anywhere">
                <span className="tabular-nums">{fillLabel(words.doneIn, { time: clock(elapsed) })}</span>
                {tokens !== undefined && (
                  <>
                    {" · "}
                    <Roll value={tokens} reduce={reduce} format={(n) => fillLabel(words.tokens, { count: n.toLocaleString(locale) })} />
                  </>
                )}
              </span>
            ) : (
              <Fade text={line} reduce={reduce} className={status === "failed" ? "text-critical" : ""} />
            )}
          </p>
        </div>
        {status !== "done" && status !== "queued" && (
          <span className="hidden shrink-0 text-label tabular-nums text-ink-muted @[400px]:inline" aria-label={fillLabel(words.elapsed, { time: clock(elapsed) })}>
            {clock(elapsed)}
          </span>
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          {running ? (
            <motion.button key="cancel" type="button" onClick={onCancel} className={secondary} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9, transition: reduce ? { duration: 0 } : spring }} transition={spring}>
              {words.cancel}
            </motion.button>
          ) : status === "failed" || status === "canceled" ? (
            <motion.button key="retry" type="button" onClick={onRetry} className={status === "failed" ? primary : secondary} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9, transition: reduce ? { duration: 0 } : spring }} transition={spring}>
              <RotateCw size={16} strokeWidth={1.5} />
              {status === "failed" ? words.retry : words.startAgain}
            </motion.button>
          ) : (
            <motion.div key="done" className="flex shrink-0 items-center gap-1.5" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9, transition: reduce ? { duration: 0 } : spring }} transition={spring}>
              {output && (
                <button type="button" aria-label={copied ? words.copied : words.copy} title={words.copy} onClick={copy} className={iconBtn}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={copied ? "y" : "n"} className="grid" initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.6 }} transition={bouncy}>
                      {copied ? <Check size={16} strokeWidth={2} className="text-positive" /> : <Copy size={16} strokeWidth={1.5} />}
                    </motion.span>
                  </AnimatePresence>
                </button>
              )}
              {output && (
                <button type="button" aria-expanded={open} aria-controls={`${id}-out`} onClick={() => setOpen(!open)} className={secondary}>
                  <span className="hidden @[360px]:inline">{open ? words.hide : words.show}</span>
                  <span className="@[360px]:hidden">{words.output}</span>
                  <motion.span className="grid" animate={{ rotate: open ? 180 : 0 }} transition={spring}>
                    <ChevronDown size={16} strokeWidth={1.5} />
                  </motion.span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Working body: the rail, the shimmer bar and the live tail. It folds away when the run is done. */}
      <AnimatePresence initial={false}>
        {status !== "done" && (
          <motion.div
            key="body"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 34 }}
            className="overflow-hidden"
          >
            {/* pt-2 leaves room for the running dot's pulse inside the fold's clip. */}
            <div className="flex flex-col gap-4 px-4 pb-4 pt-2 @[400px]:px-5 @[400px]:pb-5">
              <StageRail stages={stages} stage={at} status={status} reduce={reduce} words={words} />
              <div className="flex items-center gap-3">
                <div
                  role="progressbar"
                  aria-label={title}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={status === "queued" ? undefined : Math.round(pct * 100)}
                  className="relative h-2 flex-1 overflow-hidden rounded-full bg-rail"
                >
                  {status === "queued" ? (
                    // Waiting: a faint glint drifts along the empty track.
                    <span className={`absolute inset-y-0 left-0 w-1/3 rounded-full bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-ai-ink)_35%,transparent),transparent)] dark:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-ai-ink)_40%,transparent),transparent)] ${reduce ? "hidden" : "motion-safe:animate-[gpqueue_1.6s_ease-in-out_infinite]"}`} />
                  ) : (
                    <motion.span
                      className={`absolute inset-y-0 start-0 overflow-hidden rounded-full transition-colors duration-300 ${
                        status === "failed" ? "bg-critical" : status === "canceled" ? "bg-ink-faint" : "bg-ai"
                      }`}
                      initial={false}
                      animate={{ width: `${Math.max(pct * 100, 3)}%` }}
                      transition={reduce ? { duration: 0 } : { duration: 0.6, ease }}
                    >
                      {status === "generating" && !reduce && (
                        <span className="absolute inset-y-0 left-0 w-2/5 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--kiln-glint)_55%,transparent),transparent)] motion-safe:animate-[gpshimmer_1.5s_linear_infinite]" />
                      )}
                    </motion.span>
                  )}
                </div>
                <span className="w-10 shrink-0 text-end text-label font-medium text-ink">
                  {status === "queued" ? <span className="text-ink-faint">{percent(0)}</span> : <Roll value={Math.round(pct * 100)} reduce={reduce} format={percent} />}
                </span>
              </div>
              {status === "failed" && error && (
                <motion.p
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={spring}
                  className="flex items-start gap-2 rounded-control bg-critical-wash px-3.5 py-2.5 text-body leading-5 text-critical"
                >
                  <CircleAlert size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                  {error}
                </motion.p>
              )}
              {status === "queued" ? (
                // Placeholder lines while nothing is written yet.
                <div className="flex h-[66px] flex-col justify-end gap-2.5" aria-hidden>
                  {["w-11/12", "w-4/5", "w-3/5"].map((w) => (
                    <span key={w} className={`h-2.5 rounded-full bg-tint ${w}`} />
                  ))}
                </div>
              ) : (
                <LiveTail output={output} reduce={reduce} muted={status !== "generating"} />
              )}
              {tokens !== undefined && status !== "queued" && (
                <p className="-mt-1 flex items-center gap-1.5 text-label leading-5 text-ink-muted">
                  {/* Narrow cards move the clock down here. */}
                  <span className="tabular-nums @[400px]:hidden">{clock(elapsed)}</span>
                  <span aria-hidden className="@[400px]:hidden">·</span>
                  <Roll value={tokens} reduce={reduce} format={(n) => fillLabel(words.tokens, { count: n.toLocaleString(locale) })} />
                  {elapsed > 0 && status === "generating" && (
                    <>
                      <span aria-hidden>·</span>
                      <Roll value={Math.round(tokens / Math.max(1, elapsed))} reduce={reduce} format={(n) => fillLabel(words.tokensPerSecond, { count: n.toLocaleString(locale) })} />
                    </>
                  )}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Done: the full output opens under the summary. */}
      <AnimatePresence initial={false}>
        {status === "done" && open && output && (
          <motion.div
            key="out"
            id={`${id}-out`}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 34 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-2 @[400px]:px-5 @[400px]:pb-5">
              <div tabIndex={0} aria-label={words.output} className={`max-h-[200px] overflow-y-auto rounded-control bg-inset px-4 py-3 text-body leading-[22px] text-ink whitespace-pre-line ${ring}`}>
                {output}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
    </motion.section>
  );
}
