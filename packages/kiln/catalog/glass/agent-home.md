# Agent home

Liquid Glass theme · Blocks · block · original Kiln work

Connect apps, try a voice request, approve a simulated payment and undo recent actions on one mobile screen.

```tsx
import { AgentHome } from "@kilnui/react/glass/blocks";
```

Search words: mobile app, phone screen, ai assistant app, agent permissions, approve payment, voice assistant, app screen, agent dashboard.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useReduceMotion } from "@kilnui/react";
import { Avatar, type AccessRequestGrant } from "@kilnui/react/glass";
import { AgentHome, type AgentHomeApp, type AgentHomePayment } from "@kilnui/react/glass/blocks";
import { Banknote, CalendarDays, Eye, Inbox, Leaf, Receipt, ShieldAlert, ShieldCheck, Sprout } from "lucide-react";
import { useEffect, useState } from "react";

/* Juniper, the assistant of a plant shop. Connect Till, try the microphone on Ask, then slide to confirm.
   Speech, permissions and the payment are all simulated in memory. */
const COLORS = { inbox: "oklch(0.8 0.09 300)", diary: "oklch(0.86 0.15 92)", stock: "oklch(0.34 0.06 155)", till: "oklch(0.72 0.18 42)" };

const APPS: AgentHomeApp[] = [
  { id: "inbox", name: "Inbox", description: "Draft replies", icon: <Inbox />, color: COLORS.inbox },
  { id: "diary", name: "Diary", description: "Schedule visits", icon: <CalendarDays />, color: COLORS.diary },
  { id: "stock", name: "Stock", description: "Count and reorder", icon: <Sprout />, color: COLORS.stock, ink: "light" },
  {
    id: "till",
    name: "Till",
    description: "Pay suppliers",
    icon: <Receipt />,
    color: COLORS.till,
    access: {
      title: "Let Juniper use Till?",
      description: "You can change this any time in Apps.",
      defaultScopes: ["pay-suppliers"],
      scopes: [
        { id: "see-sales", label: "See sales and payouts", description: "Read only", icon: <Eye />, required: true },
        { id: "pay-suppliers", label: "Pay saved suppliers", description: "Up to $400 a day", icon: <Banknote /> },
        { id: "bank-details", label: "Change bank details", description: "Asks you every time", icon: <ShieldAlert /> },
      ],
    },
  },
];

const DURATIONS = [
  { value: "hour", label: "1 hour" },
  { value: "today", label: "Today" },
  { value: "always", label: "Always" },
];

const PAYMENT: AgentHomePayment = {
  title: "Fernhill Nursery",
  reference: "Invoice 2207",
  amount: 312.5,
  notes: [
    { id: "stock", icon: <Sprout />, text: "Matches Tuesday's delivery note" },
    { id: "diary", icon: <CalendarDays />, text: "Books their van for Thursday, 8 AM" },
    { id: "limit", icon: <ShieldCheck />, text: "Within your $400 daily limit" },
  ],
};

const LOG = [
  { id: "visit", title: "Moved the Okafor visit", detail: "Diary · 9:40 AM", icon: <CalendarDays />, color: COLORS.diary, undoable: true },
  { id: "replies", title: "Drafted 6 replies", detail: "Inbox · 9:12 AM", icon: <Inbox />, color: COLORS.inbox },
  { id: "compost", title: "Reordered 40 bags of compost", detail: "Stock · 8:55 AM", icon: <Sprout />, color: COLORS.stock, ink: "light" as const },
];

const SENTENCE = "Pay Fernhill and book a van for Thursday".split(" ");

export default function AgentHomeDemo() {
  const reduce = useReduceMotion();
  const [connected, setConnected] = useState(["inbox", "diary", "stock"]);
  const [grant, setGrant] = useState<AccessRequestGrant>();
  const [undone, setUndone] = useState<string[]>([]);
  const [listening, setListening] = useState(false);
  const [words, setWords] = useState(0);
  const [paid, setPaid] = useState(false);

  // While it listens the sentence arrives a word at a time, and the last word ends it.
  useEffect(() => {
    if (!listening) return;
    const timer = setTimeout(() => (words < SENTENCE.length ? setWords(reduce ? SENTENCE.length : words + 1) : setListening(false)), 320);
    return () => clearTimeout(timer);
  }, [listening, words, reduce]);

  const permission = !connected.includes("till") ? "Connect Till in Apps to pay Fernhill."
    : !grant?.scopes.includes("pay-suppliers") ? "Reconnect Till and allow supplier payments."
    : !connected.includes("diary") ? "Connect Diary in Apps to book the van."
    : undefined;
  const ready = words === SENTENCE.length && !listening;
  const log = paid || undone.includes("fernhill") ? [{ id: "fernhill", title: "Paid Fernhill Nursery", detail: "Till · just now", icon: <Receipt />, color: COLORS.till, undoable: true }, ...LOG] : LOG;
  return (
    <AgentHome
      className="mx-auto"
      headingLevel={3}
      action={<Avatar name="Ines Duarte" size="md" />}
      assistant={
        <span className="grid size-14 place-items-center rounded-full bg-contrast text-on-contrast">
          <Leaf size={24} />
        </span>
      }
      apps={APPS}
      connected={connected}
      onConnectedChange={setConnected}
      onAllow={(_, next) => setGrant(next)}
      durations={DURATIONS}
      transcript={ready && permission && !paid ? permission : SENTENCE.slice(0, words).join(" ")}
      listening={listening}
      onListeningChange={(next) => {
        setListening(next);
        setWords(0);
      }}
      level={0.9}
      payment={ready && (!permission || paid) ? PAYMENT : undefined}
      paid={paid}
      onPaidChange={(next) => {
        setPaid(next);
        if (next) setUndone((ids) => ids.filter((id) => id !== "fernhill"));
      }}
      undone={undone}
      onUndoneChange={setUndone}
      onUndo={(id) => {
        if (id === "fernhill") {
          setPaid(false);
          setWords(0);
        }
      }}
      log={log}
      doneCount={17 + Number(paid) - Number(undone.includes("visit"))}
      plannedCount={28}
      saved="2 h 10 min saved"
      budget={{ label: "Payments today", used: paid ? 312.5 : 0, limit: 400, text: paid ? "$312.50 of $400" : "$0 of $400" }}
      lockNote={connected.includes("till") && grant?.duration === "hour" ? "Till locks in 1 hour" : "Daily lock at 8 PM"}
    />
  );
}
```

## API

### AgentHome

`AgentHome(props: AgentHomeProps)`. Defaults: `defaultConnected = []`, `transcript = ""`, `defaultListening = false`, `defaultPaid = false`, `defaultUndone = []`, `defaultLocked = false`, `defaultView = "apps"`, `locale = "en-US"`, `headingLevel = 2`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/agent-home. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/agent-home.tsx`.
