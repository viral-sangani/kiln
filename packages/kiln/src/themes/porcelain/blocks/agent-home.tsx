"use client";

/*
 * Kiln blocks · Agent home. Original Kiln work (not ported).
 * A phone-sized app for one assistant: the apps it may use, a place to talk to it, a payment that waits for the owner,
 * and what it did today. Its sheets open inside the screen.
 */

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { Blocks as AppsIcon, ListChecks, Lock, LockOpen, Mic } from "lucide-react";
import { LayerContainer } from "../../../core/layer-container.js";
import { durations, easings } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { ActionBar } from "../components/actions/action-bar.js";
import { SlideToConfirm, type SlideToConfirmLabels } from "../components/actions/slide-to-confirm.js";
import { AccessRequest, type AccessRequestDuration, type AccessRequestGrant, type AccessRequestLabels, type AccessRequestScope } from "../components/ai-agents/access-request.js";
import { ActionLog, type ActionLogItem, type ActionLogLabels } from "../components/ai-agents/action-log.js";
import { DotWaveform, type DotWaveformProps } from "../components/ai-chat/dot-waveform.js";
import { DotTally, type DotTallyLabels } from "../components/charts/dot-tally.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Amount } from "../components/data-display/amount.js";
import { ConnectionStack, type ConnectionStackItem, type ConnectionStackLabels } from "../components/data-display/connection-stack.js";
import { Progress } from "../components/feedback/progress.js";
import { BottomSheet, type BottomSheetLabels } from "../components/overlays/bottom-sheet.js";
import type { HeadingLevel } from "./parts.js";

export type AgentHomeView = "apps" | "ask" | "today";

export interface AgentHomeApp extends ConnectionStackItem {
  /** What the Access request asks when the app is connected. Without it, Connect turns the app on straight away. */
  access?: {
    /** The question, e.g. "Let Juniper use Till?". */
    title: string;
    /** A line under it. */
    description?: string;
    /** What it could do, mildest first. */
    scopes: AccessRequestScope[];
    /** The scopes on at first. */
    defaultScopes?: string[];
  };
}

export interface AgentHomePayment {
  /** Who it pays and for what, e.g. "Fernhill Nursery". */
  title: string;
  /** Its reference, on the right, e.g. "Invoice 2207". */
  reference?: string;
  /** The sum, e.g. 312.5. */
  amount: number;
  /** ISO 4217 currency (default "USD"). */
  currency?: string;
  /** What the assistant checked or will do with it, e.g. "Matches the delivery note". */
  notes?: { id: string; icon?: ReactNode; text: string }[];
}

/** Words the block writes itself. `{name}`, `{on}` and `{total}` are filled in. */
export interface AgentHomeLabels {
  /** The name of the connections screen. */
  apps: string;
  /** The name of the voice screen. */
  ask: string;
  /** The name of the activity screen. */
  today: string;
  /** Names the view switcher. */
  views: string;
  /** Above the Apps heading, e.g. (on, total) => `${on} of ${total} connected`. */
  connected: (on: number, total: number) => string;
  /** The Access request's sheet, e.g. (app) => `Connect ${app}`. */
  connectTitle: (app: string) => string;
  /** Over the words while it listens, and while it does not. */
  listening: string;
  /** The status when the microphone is off. */
  ready: string;
  /** Shown in place of the words before anything was said. */
  prompt: string;
  /** The microphone button, by state. */
  listen: string;
  /** Stops voice input. */
  stop: string;
  /** Over the day's count. */
  done: string;
  /** The payment's slider, and what it says once it is through. */
  pay: string;
  /** The confirmation after a payment. */
  paid: string;
  /** The bar that locks every app, by state. */
  open: (count: number) => string;
  /** Locks all apps. */
  lock: string;
  /** The status when all apps are locked. */
  locked: string;
  /** Unlocks the apps again. */
  unlock: string;
  /** Connection button labels. */
  connections?: Partial<ConnectionStackLabels>;
  /** Permission choices and decisions. */
  access?: Partial<AccessRequestLabels>;
  /** Sheet controls and announcements. */
  sheet?: Partial<BottomSheetLabels>;
  /** Payment confirmation hint. */
  slider?: Partial<SlideToConfirmLabels>;
  /** Action history and Undo announcements. */
  history?: Partial<ActionLogLabels>;
  /** Summary of the day's count. */
  tally?: Partial<DotTallyLabels>;
}

const LABELS: AgentHomeLabels = {
  apps: "Apps",
  ask: "Ask",
  today: "Today",
  views: "Screen",
  connected: (on, total) => `${on} of ${total} connected`,
  connectTitle: (app) => `Connect ${app}`,
  listening: "Listening",
  ready: "Ready",
  prompt: "What needs doing?",
  listen: "Start listening",
  stop: "Stop listening",
  done: "Done today",
  pay: "Slide to pay",
  paid: "Paid",
  open: (count) => (count === 1 ? "1 app open" : `${count} apps open`),
  lock: "Lock all",
  locked: "Every app is locked",
  unlock: "Unlock",
};

export interface AgentHomeProps extends Omit<ComponentProps<"section">, "children" | "title"> {
  /** The heading on the apps screen, e.g. "My apps". Defaults to the name of that screen. */
  title?: ReactNode;
  /** An account button or avatar at the top right of Apps and Ask. */
  action?: ReactNode;
  /** The assistant's mark in an Access request, a 56 px visual. */
  assistant?: ReactNode;
  /** The apps, top card first. */
  apps: AgentHomeApp[];
  /** The ids of the connected apps, when you control them. */
  connected?: string[];
  /** The ids connected at first, uncontrolled. */
  defaultConnected?: string[];
  /** Called with the connected ids after one joins or leaves. */
  onConnectedChange?: (connected: string[]) => void;
  /** How long access can last, for every Access request. */
  durations?: AccessRequestDuration[];
  /** Called with the app and what was allowed. */
  onAllow?: (appId: string, grant: AccessRequestGrant) => void;
  /** What the assistant heard so far; grow it as words arrive. */
  transcript?: string;
  /** Whether it is listening. You own the microphone. */
  listening?: boolean;
  /** Whether the microphone starts on, uncontrolled. Default false. */
  defaultListening?: boolean;
  /** Called when the microphone button is pressed or the person leaves Ask. */
  onListeningChange?: (listening: boolean) => void;
  /** The live input level, 0 to 1. */
  level?: DotWaveformProps["level"];
  /** A payment that waits for the owner, under the words that asked for it. */
  payment?: AgentHomePayment;
  /** Whether the payment is complete, when you control it. Reset this for a new invoice. */
  paid?: boolean;
  /** Whether the initial payment is complete, uncontrolled. Default false. */
  defaultPaid?: boolean;
  /** Called after a deliberate slide or keyboard confirmation. The host handles the payment. */
  onPaidChange?: (paid: boolean) => void;
  /** What was done today, newest first. */
  log: ActionLogItem[];
  /** Ids of actions already undone, when you control the log. */
  undone?: string[];
  /** Ids already undone at first, uncontrolled. */
  defaultUndone?: string[];
  /** Called with all undone ids when a person presses Undo. */
  onUndoneChange?: (ids: string[]) => void;
  /** Called with the id of the action to undo. */
  onUndo?: (id: string) => void;
  /** How many things were done today. Defaults to the log's length. */
  doneCount?: number;
  /** How many were planned, one dot each. */
  plannedCount: number;
  /** A line under the count, e.g. "2 h 10 min saved". */
  saved?: string;
  /** Money spent today against the day's limit. */
  budget?: { label: string; used: number; limit: number; text: string };
  /** Under the lock bar's fact, e.g. "They lock at 8 PM". */
  lockNote?: string;
  /** Whether every app is locked, when you control it. */
  locked?: boolean;
  /** Starts with all apps locked, uncontrolled. Default false. */
  defaultLocked?: boolean;
  /** Called when the bar locks or unlocks the apps. */
  onLockedChange?: (locked: boolean) => void;
  /** The view on screen, when you control it. */
  view?: AgentHomeView;
  /** The view at first (default "apps"). */
  defaultView?: AgentHomeView;
  /** Called with the new view. */
  onViewChange?: (view: AgentHomeView) => void;
  /** BCP 47 locale for the sums (default "en-US"). */
  locale?: string;
  /** Words the block writes itself; English by default. */
  labels?: Partial<AgentHomeLabels>;
  /** The views' heading level (default 2). */
  headingLevel?: HeadingLevel;
}

/** What was heard, one word at a time: each new word comes into focus as it lands. */
function Heard({ text, reduce }: { text: string; reduce: boolean }) {
  return (
    <span dir="auto" aria-live="polite">
      {text.split(/\s+/).filter(Boolean).map((word, i) => (
        <motion.span key={`${i}-${word}`} className="inline-block max-w-full whitespace-pre-wrap [overflow-wrap:anywhere]" initial={reduce ? false : { opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: durations.slow, ease: easings.out }}>
          {`${word} `}
        </motion.span>
      ))}
    </span>
  );
}

export function AgentHome({
  title,
  action,
  assistant,
  apps,
  connected: connectedProp,
  defaultConnected = [],
  onConnectedChange,
  durations: lengths,
  onAllow,
  transcript = "",
  listening: listeningProp,
  defaultListening = false,
  onListeningChange,
  level,
  payment,
  paid: paidProp,
  defaultPaid = false,
  onPaidChange,
  undone: undoneProp,
  defaultUndone = [],
  onUndoneChange,
  onUndo,
  log,
  doneCount,
  plannedCount,
  saved,
  budget,
  lockNote,
  locked: lockedProp,
  defaultLocked = false,
  onLockedChange,
  view: viewProp,
  defaultView = "apps",
  onViewChange,
  locale = "en-US",
  labels,
  headingLevel = 2,
  className = "",
  ...rest
}: AgentHomeProps) {
  const t = { ...LABELS, ...labels };
  const id = useId();
  const reduce = useReduceMotion();
  const [view, setView] = useControllableState<AgentHomeView>(viewProp, defaultView, onViewChange);
  const [connected, setConnected] = useControllableState(connectedProp, defaultConnected, onConnectedChange);
  const [locked, setLocked] = useControllableState(lockedProp, defaultLocked, onLockedChange);
  const [listening, setListening] = useControllableState(listeningProp, defaultListening, onListeningChange);
  const [paid, setPaid] = useControllableState(paidProp, defaultPaid, onPaidChange);
  const [undone, setUndone] = useControllableState(undoneProp, defaultUndone, onUndoneChange);
  const [asking, setAsking] = useState<AgentHomeApp | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const Heading = `h${headingLevel}` as const;
  const done = doneCount ?? log.length;
  const lockBar = (
    <ActionBar
      title={locked ? t.locked : t.open(connected.length)}
      description={locked ? undefined : lockNote}
      action={{ label: locked ? t.unlock : t.lock, icon: locked ? <LockOpen /> : <Lock />, onClick: () => setLocked(!locked) }}
    />
  );

  const connect = (appId: string) => {
    const app = apps.find((a) => a.id === appId);
    if (!app?.access) return setConnected([...connected, appId]);
    setAsking(app);
    setSheetOpen(true);
  };

  const head = (over: ReactNode, title: ReactNode) => (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-label leading-5 text-ink-muted">{over}</p>
        <Heading id={`${id}-title`} className="text-display-sm font-semibold leading-9 tracking-[-0.035em] text-ink">
          {title}
        </Heading>
      </div>
      {action && <div className="shrink-0 pt-1">{action}</div>}
    </header>
  );

  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`@container w-full max-w-[400px] ${className}`}>
      <LayerContainer className="relative flex flex-col rounded-panel-lg bg-panel text-ink shadow-floating" style={{ height: "clamp(480px, 100svh, 760px)" }}>
        <div key={view} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-7 pb-4">
          <motion.div className="flex min-h-full flex-col" initial={reduce ? false : { opacity: 0.85 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : durations.fast }}>
            {view === "apps" && (
              <>
                {head(t.connected(connected.length, apps.length), title ?? t.apps)}
                <ConnectionStack
                  className="mt-5"
                  items={locked ? apps.map((app) => ({ ...app, disabled: true })) : apps}
                  value={connected}
                  onValueChange={setConnected}
                  onConnect={connect}
                  labels={t.connections}
                />
                <div className="mt-auto pt-5">{lockBar}</div>
              </>
            )}

            {view === "ask" && (
              <>
                {head(
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className={`size-1.5 rounded-full ${listening ? "bg-signal" : "bg-rail-strong"}`} />
                    {listening ? t.listening : t.ready}
                  </span>,
                  transcript ? <Heard text={transcript} reduce={reduce} /> : <span className="text-ink-faint">{t.prompt}</span>,
                )}
                <div className="mt-auto flex flex-col items-center pt-6">
                  {!locked && <DotWaveform active={listening} level={level} columns={46} rows={payment && !listening ? 3 : 12} />}
                  {locked ? lockBar : payment && !listening ? (
                    // Dark in both modes, with the tokens to match, so everything in it reads as one decision.
                    <div className="dark @container mt-5 w-full rounded-panel-lg bg-spotlight p-4 text-ink">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-body-lg font-semibold leading-5">{payment.title}</p>
                        {payment.reference && <p className="text-label leading-5 text-ink-muted">{payment.reference}</p>}
                      </div>
                      <Amount className="mt-3" size="xl" accent value={payment.amount} currency={payment.currency} locale={locale} />
                      {payment.notes && payment.notes.length > 0 && (
                        <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 rounded-nested bg-tint px-4 py-3.5">
                          {payment.notes.map((note) => (
                            <li key={note.id} className="flex items-center gap-3 text-label leading-5">
                              {note.icon && <span aria-hidden className="flex shrink-0 text-ink-muted [&_svg]:size-4">{note.icon}</span>}
                              {note.text}
                            </li>
                          ))}
                        </ul>
                      )}
                      <SlideToConfirm
                        className="mt-3 w-full"
                        label={t.pay}
                        completeLabel={t.paid}
                        resetDelay={0}
                        completed={paid}
                        onCompletedChange={setPaid}
                        labels={t.slider}
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={listening}
                      aria-label={listening ? t.stop : t.listen}
                      onClick={() => setListening(!listening)}
                      className={`mb-3 mt-6 grid size-16 place-items-center rounded-full outline-none transition-[background-color,scale] duration-200 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel active:scale-[0.97] motion-reduce:active:scale-100 ${listening ? "bg-signal-ink text-on-contrast" : "bg-contrast text-on-contrast"}`}
                    >
                      <Mic aria-hidden size={24} strokeWidth={2} />
                    </button>
                  )}
                </div>
              </>
            )}

            {view === "today" && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Heading id={`${id}-title`} className="text-label leading-5 text-ink-muted">
                      {t.done}
                    </Heading>
                    <p className="text-[3.5rem] font-semibold leading-none tracking-tighter tabular-nums">{done.toLocaleString(locale)}</p>
                    {saved && <p className="text-label font-medium leading-5 text-signal-ink">{saved}</p>}
                  </div>
                  <DotTally className="pt-2" value={done} total={plannedCount} label={t.done} size="lg" labels={t.tally} locale={locale} />
                </div>
                <ActionLog className="mt-5" items={log} aria-label={t.done} undone={undone} onUndoneChange={setUndone} onUndo={onUndo} labels={t.history} />
                {budget && <Progress className="mt-5" tone="accent" label={budget.label} value={budget.used} max={budget.limit} valueText={budget.text} />}
                <div className="mt-auto pt-5">{lockBar}</div>
              </>
            )}
          </motion.div>
        </div>

        <div className="px-4 pb-5 pt-3">
          <SegmentedControl
            aria-label={t.views}
            className="[&_[role=radio]]:px-2 @max-xs:[&_svg]:hidden"
            fullWidth
            size="lg"
            shape="pill"
            value={view}
            onValueChange={(next) => {
              if (next !== "ask" && listening) setListening(false);
              setView(next as AgentHomeView);
            }}
            options={[
              { value: "apps", label: t.apps, icon: <AppsIcon /> },
              { value: "ask", label: t.ask, icon: <Mic /> },
              { value: "today", label: t.today, icon: <ListChecks /> },
            ]}
          />
        </div>

        <BottomSheet title={asking ? t.connectTitle(asking.name) : ""} open={sheetOpen && !locked && view === "apps"} onOpenChange={setSheetOpen} snapPoints={[0.86]} labels={t.sheet}>
          {({ close }) =>
            asking?.access && (
              <AccessRequest
                key={asking.id}
                variant="plain"
                headingLevel={headingLevel === 4 ? 4 : ((headingLevel + 1) as 3 | 4)}
                title={asking.access.title}
                description={asking.access.description}
                requester={assistant}
                resource={
                  <span className="grid size-14 place-items-center rounded-nested [&_svg]:size-6" style={{ background: asking.color, color: asking.ink === "light" ? "var(--kiln-on-spotlight)" : "var(--kiln-spotlight)" }}>
                    {asking.icon}
                  </span>
                }
                scopes={asking.access.scopes}
                defaultValue={asking.access.defaultScopes}
                durations={lengths}
                labels={t.access}
                onDeny={close}
                onAllow={(grant) => {
                  setConnected([...connected, asking.id]);
                  onAllow?.(asking.id, grant);
                  close();
                }}
              />
            )
          }
        </BottomSheet>
      </LayerContainer>
    </section>
  );
}
