import {
  AudioPlayer,
  Avatar,
  AvatarGroup,
  AvatarStack,
  Badge,
  BrandLogoProvider,
  BrandMark,
  Button,
  CodeBlock,
  Kbd,
  KbdCombo,
  Leaderboard,
  RollingNumber,
  SortableList,
  StatCard,
  Timeline,
  type AudioPlayerHandle,
  type AvatarStackPerson,
  type AvatarStatus,
  type CodeBlockTab,
  type LeaderboardPeriod,
  type SortableListItem,
  type TimelineEvent,
} from "@kiln/ui/porcelain";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  CircleCheck,
  Eye,
  FilePlus,
  FileText,
  Handshake,
  Inbox,
  Mail,
  Phone,
  Plus,
  Send,
  StickyNote,
  Trophy,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Demo } from "../types";
import { DataTable, Pagination, sortDataTableRows, type DataTableColumn, type DataTableSort } from "@kiln/ui/porcelain";
import { FilterToolbar, type FilterToolbarField, type FilterToolbarFilters, type FilterToolbarSort, type FilterToolbarView } from "@kiln/ui/porcelain";
import { JsonViewer, type JsonViewerCopyDetail } from "@kiln/ui/porcelain";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@kiln/ui/porcelain";
import { Flag, LayoutGrid, List, UserRound } from "lucide-react";
import { IconButton } from "@kiln/ui/porcelain";
import { EyeOff } from "lucide-react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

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

function AudioPlayerDemo() {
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
        <ol aria-label="Transcript" className="flex w-full flex-col gap-0.5 rounded-panel bg-panel p-2 shadow-resting">
          {CALL_TRANSCRIPT.map((line, i) => (
            <li key={line.at}>
              <button
                type="button"
                aria-current={i === current ? "true" : undefined}
                onClick={() => player.current?.seek(line.at)}
                className={`flex w-full items-start gap-3 rounded-control-sm px-2 py-1.5 text-left transition-colors hover:bg-inset ${i === current ? "bg-inset" : ""} ${focusRing}`}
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
          <span className="font-medium text-ink">Mara Okafor</span> · 9:41 AM
        </p>
        <AudioPlayer layout="compact" duration={23} aria-label="Voice note from Mara Okafor" />
      </div>
    </div>
  );
}

// ─── Avatar ─────────────────────────────────────────────────────────────────────────────────────

const PRESENCE: { status: AvatarStatus; label: string }[] = [
  { status: "online", label: "Online" },
  { status: "away", label: "Away" },
  { status: "busy", label: "Busy" },
  { status: "offline", label: "Offline" },
];

const SHARED_WITH = ["Mara Okafor", "Tomas Lindqvist", "Priya Raman", "Jonah Weiss", "Aiko Tanaka", "Luis Ferreira", "Nadia Haddad"];

/** An invented workspace logo: two overlapping discs. */
function HaldenLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="9" cy="12" r="6.5" className="fill-signal" />
      <circle cx="15" cy="12" r="6.5" className="fill-positive" fillOpacity={0.8} />
    </svg>
  );
}

function AvatarDemo() {
  const [status, setStatus] = useState<AvatarStatus>("online");
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar name="Mara Okafor" size="xl" status={status} />
        <div className="min-w-0">
          <p className="truncate text-body-lg font-medium leading-6 text-ink">Mara Okafor</p>
          <p className="truncate text-label leading-5 text-ink-muted">Product designer · Lisbon</p>
          <div role="group" aria-label="Set status" className="mt-2 flex flex-wrap gap-1">
            {PRESENCE.map((p) => (
              <Button
                key={p.status}
                size="xs"
                variant={p.status === status ? "secondary" : "ghost"}
                aria-pressed={p.status === status}
                onClick={() => setStatus(p.status)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
        <Avatar name="Jonah Weiss" size="xs" />
        <Avatar name="Aiko Tanaka" size="sm" status="away" />
        <Avatar name="Luis Ferreira" size="md" />
        <Avatar name="Nadia Haddad" size="lg" status="busy" />
        <Avatar size="lg" aria-label="Guest" />
        <Avatar name="Halden Studio" shape="square" size="lg" logo={<HaldenLogo />} />
        <Avatar name="Design team" shape="square" size="lg" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-label leading-5 text-ink-muted">Shared with</span>
        <AvatarGroup people={SHARED_WITH.map((name) => ({ name }))} max={4} />
      </div>
    </div>
  );
}

// ─── Avatar stack ───────────────────────────────────────────────────────────────────────────────

const IN_DOCUMENT: AvatarStackPerson[] = [
  { id: "mara", name: "Mara Okafor", meta: "Editing" },
  { id: "tomas", name: "Tomas Lindqvist", meta: "Viewing" },
  { id: "priya", name: "Priya Raman", meta: "Commenting" },
  { id: "jonah", name: "Jonah Weiss", meta: "Viewing" },
  { id: "aiko", name: "Aiko Tanaka", meta: "Viewing" },
  { id: "luis", name: "Luis Ferreira", meta: "Idle for 4 min" },
  { id: "nadia", name: "Nadia Haddad", meta: "Owner" },
];

const REVIEWERS: AvatarStackPerson[] = [{ name: "Priya Raman" }, { name: "Elif Demir" }, { name: "Jonah Weiss" }];

function AvatarStackDemo() {
  const [following, setFollowing] = useState<AvatarStackPerson | null>(null);
  const [others, setOthers] = useState<AvatarStackPerson[] | null>(null);
  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-body font-medium leading-5 text-ink">Q4 pricing review</p>
          <p className="text-caption leading-4 text-ink-muted">Edited 2 min ago</p>
        </div>
        <AvatarStack
          people={IN_DOCUMENT}
          aria-label={`${IN_DOCUMENT.length} people in this document`}
          onPersonClick={(person) => setFollowing((now) => (now?.id === person.id ? null : person))}
          onMoreClick={(hidden) => setOthers((open) => (open ? null : hidden))}
        />
      </div>
      {others && (
        <ul aria-label="Also in this document" className="mt-3 flex flex-col gap-1.5 rounded-control bg-inset px-3 py-2.5">
          {others.map((p) => (
            <li key={p.id ?? p.name} className="flex items-center justify-between gap-3 text-label leading-5">
              <span className="truncate text-ink">{p.name}</span>
              <span className="shrink-0 text-ink-muted">{p.meta}</span>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-3 rounded-control bg-inset px-3 py-2 text-label leading-5 text-ink-muted">
        {following ? (
          <>
            Following <span className="font-medium text-ink">{following.name}</span>. Select the same face again to stop.
          </>
        ) : (
          "Select a face to follow that person around the document."
        )}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Reviewers</span>
        <AvatarStack people={REVIEWERS} size={24} aria-label="3 reviewers" />
      </div>
    </div>
  );
}

// ─── Brand mark ─────────────────────────────────────────────────────────────────────────────────

/** Invented marks for invented companies. Drawn in currentColor, so they follow the tile's ink. */
function QuillbaseMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M13.6 2.2C8.9 2.6 5.3 5.9 4.1 10.7L3 13.8l1.1-.3 1.2-2.6c2.2-.2 4-1.3 5.2-3.1-.9.2-1.9.1-2.7-.3 1.7-.3 2.9-1.2 3.7-2.6-.8.1-1.6 0-2.3-.3 1.6-.4 2.7-1.2 3.4-2.4Z" />
    </svg>
  );
}

function FerncrestMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 1.5 14.5 13.5h-13L8 1.5Zm0 4.2L4.9 11.5h6.2L8 5.7Z" fillRule="evenodd" />
    </svg>
  );
}

const APPS = [
  { name: "Larkspur Mail", about: "Sends invoices and payment reminders" },
  { name: "Quillbase Docs", about: "Attaches signed contracts to invoices" },
  { name: "Ferncrest Pay", about: "Takes card and bank payments" },
  { name: "Mossgate CRM", about: "Keeps clients and contacts in sync" },
];

function BrandMarkDemo() {
  const [connected, setConnected] = useState<Record<string, boolean>>({ "Larkspur Mail": true, "Ferncrest Pay": true });
  return (
    // The provider is how an app registers its logos once; Quillbase finds its mark here, Ferncrest passes one directly,
    // and the other two fall back to a letter tile.
    <BrandLogoProvider logos={{ "Quillbase Docs": (size) => <QuillbaseMark size={size} /> }}>
      <div className={panel}>
        <p className="text-body font-medium leading-5 text-ink">Connected apps</p>
        <ul className="mt-1 divide-y divide-line">
          {APPS.map((app) => {
            const on = Boolean(connected[app.name]);
            return (
              <li key={app.name} className="flex items-center gap-3 py-2.5">
                <BrandMark
                  name={app.name}
                  variant="tile"
                  size={20}
                  logo={app.name === "Ferncrest Pay" ? <FerncrestMark size={20} /> : undefined}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-body leading-5 text-ink">{app.name}</span>
                    {on && (
                      <Badge tone="success" size="sm" dot>
                        Connected
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-caption leading-4 text-ink-muted">{app.about}</p>
                </div>
                <Button
                  size="xs"
                  variant={on ? "ghost" : "secondary"}
                  aria-label={`${on ? "Disconnect" : "Connect"} ${app.name}`}
                  onClick={() => setConnected((all) => ({ ...all, [app.name]: !on }))}
                >
                  {on ? "Disconnect" : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
        <p className="flex items-center gap-1.5 border-t border-line pt-3 text-caption leading-4 text-ink-muted">
          Clients last synced from
          <BrandMark name="Mossgate CRM" size={14} />
          <span className="text-ink">Mossgate CRM</span>, 5 min ago
        </p>
      </div>
    </BrandLogoProvider>
  );
}

// ─── Code block ─────────────────────────────────────────────────────────────────────────────────

const API_TABS: CodeBlockTab[] = [
  {
    id: "node",
    label: "Node.js",
    language: "ts",
    code: `import { Tallybook } from "@tallybook/node";

const tally = new Tallybook(process.env.TALLYBOOK_KEY);

// Create the invoice and email it in one call.
const invoice = await tally.invoices.create({
  client: "cli_halden_studio",
  currency: "usd",
  lines: [{ description: "Brand refresh, phase 2", amount: 125000 }],
  send: true,
});

// invoice.total === 125000, invoice.status === "sent"`,
    highlight: [6, 7, 8, 9, 10, 11],
  },
  {
    id: "python",
    label: "Python",
    language: "python",
    code: `import os
from tallybook import Tallybook

tally = Tallybook(os.environ["TALLYBOOK_KEY"])

# Create the invoice and email it in one call.
invoice = tally.invoices.create(
    client="cli_halden_studio",
    currency="usd",
    lines=[{"description": "Brand refresh, phase 2", "amount": 125000}],
    send=True,
)

# invoice.total == 125000, invoice.status == "sent"`,
    highlight: [7, 8, 9, 10, 11, 12],
  },
  {
    id: "curl",
    label: "cURL",
    language: "bash",
    code: `curl https://api.tallybook.example/v1/invoices \\
  -H "Authorization: Bearer $TALLYBOOK_KEY" \\
  -d client=cli_halden_studio \\
  -d currency=usd \\
  -d "lines[0][description]=Brand refresh, phase 2" \\
  -d "lines[0][amount]=125000" \\
  -d send=true`,
  },
];

const SETUP: Record<string, { title: string; code: string }> = {
  node: { title: "Install", code: "npm install @tallybook/node" },
  python: { title: "Install", code: "pip install tallybook" },
  curl: { title: "Set your key", code: 'export TALLYBOOK_KEY="your-test-key"' },
};

function CodeBlockDemo() {
  // One language choice drives both blocks, the way a docs page keeps its snippets in step.
  const [language, setLanguage] = useState("node");
  const setup = SETUP[language];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <CodeBlock title={setup.title} language="bash" code={setup.code} lineNumbers={false} />
      <CodeBlock tabs={API_TABS} value={language} onValueChange={setLanguage} />
    </div>
  );
}

// ─── Kbd ────────────────────────────────────────────────────────────────────────────────────────

const SHORTCUTS: { action: string; keys: string[]; separator?: string }[] = [
  { action: "Search everything", keys: ["⌘", "K"] },
  { action: "New invoice", keys: ["C"] },
  { action: "Go to inbox", keys: ["G", "I"], separator: "then" },
  { action: "Send the invoice", keys: ["⌘", "↵"] },
  { action: "Close the panel", keys: ["⎋"] },
];

const KEY_GLYPHS: Record<string, string> = { Meta: "⌘", Control: "⌃", Alt: "⌥", Shift: "⇧", Enter: "↵", Escape: "⎋", Backspace: "⌫", Tab: "⇥" };
const keyLabel = (key: string) => KEY_GLYPHS[key] ?? (key.length === 1 ? key.toUpperCase() : key);

function KbdDemo() {
  // The keys held down right now, as the labels the chips show.
  const [held, setHeld] = useState<string[]>([]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = keyLabel(e.key);
      setHeld((now) => (now.includes(k) ? now : [...now, k]));
    };
    const up = (e: KeyboardEvent) => {
      // macOS sends no keyup for other keys while ⌘ is down, so letting go of ⌘ releases everything.
      if (e.key === "Meta") return setHeld([]);
      const k = keyLabel(e.key);
      setHeld((now) => now.filter((x) => x !== k));
    };
    const release = () => setHeld([]);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, []);

  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-body font-medium leading-5 text-ink">Keyboard shortcuts</p>
        <span className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          Open with
          <Kbd variant="soft" size="md" pressed={held.includes("?")}>
            ?
          </Kbd>
        </span>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {SHORTCUTS.map((s) => (
          <li key={s.action} className="flex items-center justify-between gap-3 py-2">
            <span className="text-body leading-5 text-ink">{s.action}</span>
            <KbdCombo keys={s.keys} separator={s.separator} pressed={held} />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="flex flex-wrap items-center gap-1 text-caption leading-4 text-ink-muted">
          Hold <Kbd>⌘</Kbd> or press <Kbd>G</Kbd> to see the keys go down.
        </p>
        {/* Inverse keys sit on dark fills, like this tooltip. */}
        <span className="inline-flex items-center gap-2 rounded-control bg-contrast px-2.5 py-1.5 text-caption leading-4 text-on-contrast shadow-floating">
          Search
          <KbdCombo keys={["⌘", "K"]} variant="inverse" pressed={held} />
        </span>
      </div>
    </div>
  );
}

// ─── Leaderboard ────────────────────────────────────────────────────────────────────────────────

const REPS = [
  { id: "mara", name: "Mara Okafor", meta: "Enterprise · West" },
  { id: "tomas", name: "Tomas Lindqvist", meta: "Mid-market · North" },
  { id: "priya", name: "Priya Raman", meta: "Enterprise · East" },
  { id: "jonah", name: "Jonah Weiss", meta: "SMB · Central" },
  { id: "aiko", name: "Aiko Tanaka", meta: "Mid-market · West" },
  { id: "luis", name: "Luis Ferreira", meta: "SMB · South" },
  { id: "nadia", name: "Nadia Haddad", meta: "Enterprise · Central" },
  { id: "sam", name: "Sam Carter", meta: "Mid-market · East" },
  { id: "elif", name: "Elif Demir", meta: "SMB · North" },
];

type Scores = Record<string, number>;

/** A period of closed revenue; each rep's delta is worked out from their rank in the period before. */
function revenuePeriod(id: string, label: string, now: Scores, before: Scores): LeaderboardPeriod {
  const rank = (scores: Scores) => Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  const nowRank = rank(now);
  const beforeRank = rank(before);
  return {
    id,
    label,
    rows: REPS.map((rep) => ({ ...rep, score: now[rep.id], delta: beforeRank.indexOf(rep.id) - nowRank.indexOf(rep.id) })),
  };
}

const PERIODS: LeaderboardPeriod[] = [
  revenuePeriod(
    "week",
    "Week",
    { mara: 48200, tomas: 41750, priya: 39900, jonah: 27300, aiko: 25650, luis: 19800, nadia: 18400, sam: 15200, elif: 12950 },
    { mara: 39100, tomas: 44300, priya: 31250, jonah: 22800, aiko: 28400, luis: 16700, nadia: 23900, sam: 17600, elif: 9800 },
  ),
  revenuePeriod(
    "month",
    "Month",
    { mara: 182400, tomas: 171900, priya: 196300, jonah: 118200, aiko: 124750, luis: 87300, nadia: 143600, sam: 131050, elif: 64200 },
    { mara: 171300, tomas: 158900, priya: 160200, jonah: 121700, aiko: 118300, luis: 79900, nadia: 149800, sam: 102400, elif: 70100 },
  ),
  revenuePeriod(
    "quarter",
    "Quarter",
    { mara: 512800, tomas: 498300, priya: 541700, jonah: 356900, aiko: 377200, luis: 268400, nadia: 433100, sam: 501200, elif: 201500 },
    { mara: 488900, tomas: 463000, priya: 470400, jonah: 372500, aiko: 365800, luis: 251900, nadia: 401700, sam: 352100, elif: 214300 },
  ),
];

function LeaderboardDemo() {
  const [period, setPeriod] = useState("week");
  const current = PERIODS.find((p) => p.id === period) ?? PERIODS[0];
  const total = current.rows.reduce((sum, row) => sum + row.score, 0);
  return (
    <Leaderboard
      title="Top reps"
      description={`Closed revenue · team total ${usd0.format(total)}`}
      periods={PERIODS}
      period={period}
      onPeriodChange={setPeriod}
      you="sam"
      format={(v) => usd0.format(v)}
    />
  );
}

// ─── Rolling number ─────────────────────────────────────────────────────────────────────────────

function RollingNumberDemo() {
  // Whole cents, so every sum stays exact.
  const [balance, setBalance] = useState(1_248_035);
  const [hidden, setHidden] = useState(false);
  const [tickets, setTickets] = useState(42);
  const [visitors, setVisitors] = useState(3_918);
  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <p className="text-label leading-5 text-ink-muted">Available balance</p>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label={hidden ? "Show balance" : "Hide balance"}
            aria-pressed={hidden}
            onClick={() => setHidden((h) => !h)}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </IconButton>
        </div>
        {/* Masked, the digits turn to dots and the chip hides; screen readers hear the mask label instead. */}
        <RollingNumber value={balance / 100} label="Available balance" masked={hidden} maskLabel="Balance hidden" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<ArrowDownLeft />} onClick={() => setBalance((b) => b + 128_460)}>
            Receive $1,284.60
          </Button>
          <Button size="sm" variant="secondary" leadingIcon={<ArrowUpRight />} disabled={balance < 48_000} onClick={() => setBalance((b) => b - 48_000)}>
            Pay $480.00
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Open support tickets</p>
        {/* Fewer tickets is the good news here, so a drop shows green. */}
        <RollingNumber
          value={tickets}
          size="md"
          format={(v) => Math.round(v).toLocaleString("en-US")}
          goodDirection="down"
          label="Open support tickets"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" disabled={tickets === 0} onClick={() => setTickets((t) => Math.max(0, t - 5))}>
            Resolve 5
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setTickets((t) => t + 2)}>
            2 new tickets
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Visitors right now</p>
        {/* Each digit rolls on its own reel, the first time in view and on every change after. */}
        <RollingNumber
          value={visitors}
          size="md"
          animation="roll"
          startOnView
          delta={false}
          announce={false}
          format={(v) => Math.round(v).toLocaleString("en-US")}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 47)}>
            47 arrive
          </Button>
          <Button size="xs" variant="ghost" disabled={visitors < 120} onClick={() => setVisitors((v) => v - 120)}>
            120 leave
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Sortable list ──────────────────────────────────────────────────────────────────────────────

const DEALS: Record<string, number> = { lead: 24, qualified: 16, proposal: 9, negotiation: 5, won: 3 };
const stageIcon = { size: 18, strokeWidth: 1.5 } as const;

const STAGES: SortableListItem[] = [
  { id: "lead", label: "Lead", description: "New sign-ups and inbound forms", leading: <Inbox {...stageIcon} />, trailing: "24 deals" },
  { id: "qualified", label: "Qualified", description: "Budget and timeline confirmed", leading: <BadgeCheck {...stageIcon} />, trailing: "16 deals" },
  { id: "proposal", label: "Proposal sent", description: "The quote is with the buyer", leading: <FileText {...stageIcon} />, trailing: "9 deals" },
  { id: "negotiation", label: "Negotiation", description: "Terms and redlines", leading: <Handshake {...stageIcon} />, trailing: "5 deals" },
  { id: "won", label: "Closed won", description: "Signed and handed to onboarding", leading: <Trophy {...stageIcon} />, trailing: "3 deals" },
];

function SortableListDemo() {
  const [stages, setStages] = useState(STAGES);
  const [removed, setRemoved] = useState<{ item: SortableListItem; index: number } | null>(null);
  const deals = stages.reduce((sum, s) => sum + DEALS[s.id], 0);

  const undo = () => {
    if (!removed) return;
    setStages((now) => [...now.slice(0, removed.index), removed.item, ...now.slice(removed.index)]);
    setRemoved(null);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <p className="text-body font-medium leading-5 text-ink">Pipeline stages</p>
        <p className="text-label leading-5 tabular-nums text-ink-muted">
          {deals} deals in {stages.length} {stages.length === 1 ? "stage" : "stages"}
        </p>
      </div>
      <SortableList
        aria-label="Pipeline stages"
        items={stages}
        onItemsChange={setStages}
        removable
        // `stages` is still the list from before the removal here, so the index is where the row stood.
        onRemove={(item) => setRemoved({ item, index: stages.findIndex((s) => s.id === item.id) })}
        numbered
      />
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p role="status" className="text-label leading-5 text-ink-muted">
          {removed ? `Removed ${removed.item.textValue ?? String(removed.item.label)}.` : "Drag a handle, or focus it and press Space to move a stage."}
        </p>
        {removed ? (
          <Button size="xs" variant="secondary" onClick={undo}>
            Undo
          </Button>
        ) : (
          stages.length < STAGES.length && (
            <Button size="xs" variant="ghost" onClick={() => setStages(STAGES)}>
              Reset
            </Button>
          )
        )}
      </div>
    </div>
  );
}

// ─── Stat card ──────────────────────────────────────────────────────────────────────────────────

const DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];
const LAST_14_DAYS = [3120, 2860, 3440, 3980, 3610, 2250, 1980, 3720, 4150, 3890, 4420, 4730, 2610, 2380];
const PREVIOUS_14_DAYS = [2940, 2710, 3050, 3300, 3180, 2010, 1890, 3260, 3410, 3350, 3620, 3700, 2280, 2190];
const SALE = 1240;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

function StatCardDemo() {
  const [days, setDays] = useState(LAST_14_DAYS);
  // The headline is the sum of the line, and the delta compares it with the same 14 days before.
  const revenue = sum(days);
  const before = sum(PREVIOUS_14_DAYS);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <StatCard
          label="Revenue, last 14 days"
          value={revenue}
          format={(v) => usd0.format(v)}
          delta={((revenue - before) / before) * 100}
          comparison="vs previous 14 days"
          data={days}
          previous={PREVIOUS_14_DAYS}
          labels={DAYS}
        />
        <StatCard
          label="Logo churn"
          value={2.1}
          format={(v) => `${v.toFixed(1)}%`}
          delta={-0.4}
          deltaLabel="0.4 pts"
          goodDirection="down"
          comparison="vs November"
          data={[3.4, 3.1, 3.2, 2.8, 2.7, 2.5, 2.1]}
          labels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
        />
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Plus />} onClick={() => setDays((d) => [...d.slice(0, -1), d[d.length - 1] + SALE])}>
        Record a {usd0.format(SALE)} sale today
      </Button>
    </div>
  );
}

// ─── Timeline ───────────────────────────────────────────────────────────────────────────────────

const INVOICE_ACTIVITY: TimelineEvent[] = [
  {
    id: "paid",
    day: "Today",
    title: "Payment of $1,250.00 received",
    time: "10:42 AM",
    dateTime: "2026-12-10T10:42",
    icon: <CircleCheck strokeWidth={1.5} />,
    tone: "success",
    body: "Paid by card ending 4821. The payout lands on Dec 12.",
  },
  {
    id: "reminder",
    day: "Today",
    title: "Reminder sent to Mara Okafor",
    time: "9:00 AM",
    dateTime: "2026-12-10T09:00",
    icon: <Mail strokeWidth={1.5} />,
    body: "Sent automatically, 2 days before the due date.",
  },
  { id: "viewed", day: "Dec 8", title: "Mara Okafor viewed the invoice", time: "4:07 PM", dateTime: "2026-12-08T16:07", icon: <Eye strokeWidth={1.5} /> },
  {
    id: "sent",
    day: "Dec 6",
    title: "Invoice INV-2041 sent",
    time: "11:30 AM",
    dateTime: "2026-12-06T11:30",
    icon: <Send strokeWidth={1.5} />,
    attachments: [{ name: "INV-2041.pdf", meta: "84 KB" }],
  },
  { id: "approved", day: "Dec 6", title: "Approved by Priya Raman", time: "11:12 AM", dateTime: "2026-12-06T11:12", icon: <BadgeCheck strokeWidth={1.5} /> },
  {
    id: "created",
    day: "Dec 5",
    title: "Draft created by Tomas Lindqvist",
    time: "3:48 PM",
    dateTime: "2026-12-05T15:48",
    icon: <FilePlus strokeWidth={1.5} />,
    body: "Brand refresh, phase 2 · 1 line · $1,250.00",
  },
];

const NOTES = [
  "Mara asked for the next invoice to be split into two payments.",
  "Payout matched to the bank statement.",
  "Sent Halden Studio a thank-you for paying early.",
];

function TimelineDemo() {
  const [events, setEvents] = useState(INVOICE_ACTIVITY);
  const [expanded, setExpanded] = useState(false);
  const added = useRef(0);

  const addNote = () => {
    const n = added.current++;
    const note: TimelineEvent = {
      id: `note-${n}`,
      day: "Today",
      title: "You added a note",
      time: "Just now",
      icon: <StickyNote strokeWidth={1.5} />,
      body: NOTES[n % NOTES.length],
    };
    setEvents((all) => [note, ...all]);
  };

  return (
    <div className={panel}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-body font-medium leading-5 text-ink">INV-2041 · Halden Studio</p>
          <Badge tone="success" dot>
            Paid
          </Badge>
        </div>
        <Button size="xs" variant="secondary" leadingIcon={<StickyNote />} onClick={addNote}>
          Add note
        </Button>
      </div>
      <Timeline events={events} visible={4} expanded={expanded} onExpandedChange={setExpanded} aria-label="Invoice INV-2041 activity" />
    </div>
  );
}

// ─── Data table ─────────────────────────────────────────────────────────────────────────────────

interface Invoice {
  id: string;
  customer: string;
  status: "paid" | "due" | "overdue" | "draft";
  /** ISO date */
  issued: string;
  amount: number;
}

const INVOICES: Invoice[] = [
  { id: "INV-2041", customer: "Brightwell Studio", status: "paid", issued: "2026-11-03", amount: 4200 },
  { id: "INV-2042", customer: "Okafor & Lindqvist", status: "paid", issued: "2026-11-05", amount: 12850 },
  { id: "INV-2043", customer: "Harbour Row Bakery", status: "overdue", issued: "2026-11-08", amount: 640 },
  { id: "INV-2044", customer: "Quillbase", status: "paid", issued: "2026-11-12", amount: 9300 },
  { id: "INV-2045", customer: "Ferncrest Supply", status: "due", issued: "2026-11-15", amount: 2275 },
  { id: "INV-2046", customer: "Tidewater Clinic", status: "overdue", issued: "2026-11-18", amount: 5120 },
  { id: "INV-2047", customer: "Northfield Cycles", status: "due", issued: "2026-11-22", amount: 1480 },
  { id: "INV-2048", customer: "Brightwell Studio", status: "due", issued: "2026-11-26", amount: 3900 },
  { id: "INV-2049", customer: "Marlow Analytics", status: "draft", issued: "2026-12-01", amount: 18600 },
  { id: "INV-2050", customer: "Quillbase", status: "due", issued: "2026-12-03", amount: 7450 },
  { id: "INV-2051", customer: "Alder & Finch", status: "draft", issued: "2026-12-06", amount: 860 },
  { id: "INV-2052", customer: "Ferncrest Supply", status: "due", issued: "2026-12-08", amount: 3310 },
];

const INVOICE_STATUS = {
  paid: { label: "Paid", tone: "success" },
  due: { label: "Due", tone: "neutral" },
  overdue: { label: "Overdue", tone: "danger" },
  draft: { label: "Draft", tone: "neutral" },
} as const;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const INVOICE_COLUMNS: DataTableColumn<Invoice>[] = [
  { key: "id", header: "Invoice", sortable: true, width: 120 },
  { key: "customer", header: "Customer", sortable: true },
  {
    key: "status",
    header: "Status",
    width: 120,
    hideBelow: 520,
    text: (row) => INVOICE_STATUS[row.status].label,
    cell: (row) => (
      <Badge tone={INVOICE_STATUS[row.status].tone} size="sm" dot>
        {INVOICE_STATUS[row.status].label}
      </Badge>
    ),
  },
  { key: "issued", header: "Issued", sortable: true, width: 136, hideBelow: 640, cell: (row) => shortDate.format(new Date(`${row.issued}T12:00`)) },
  { key: "amount", header: "Amount", sortable: true, numeric: true, width: 112, cell: (row) => usd0.format(row.amount) },
];

function DataTableDemo() {
  const pageSize = 5;
  const [sort, setSort] = useState<DataTableSort | null>({ key: "issued", direction: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  // Sort every invoice, then show one page; `manualSort` tells the table the rows arrive in order.
  const rows = sortDataTableRows(INVOICES, INVOICE_COLUMNS, sort).slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex w-full flex-col gap-3">
      <DataTable
        label="Invoices"
        rows={rows}
        columns={INVOICE_COLUMNS}
        manualSort
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowActivate={(row) => setOpened(row.id)}
        minWidth={440}
        footer={<Pagination total={INVOICES.length} page={page} onPageChange={setPage} pageSize={pageSize} variant="compact" itemLabel="invoices" />}
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length} selected · {opened ? `Opened ${opened}` : "Click a row to open it"}
      </p>
    </div>
  );
}

// ─── Filter toolbar ─────────────────────────────────────────────────────────────────────────────

interface Ticket {
  id: string;
  title: string;
  status: "open" | "pending" | "closed";
  priority: "urgent" | "high" | "normal" | "low";
  assignee: string;
  /** Minutes since the last reply. */
  updated: number;
}

const TICKETS: Ticket[] = [
  { id: "T-318", title: "Refund stuck in processing", status: "open", priority: "urgent", assignee: "Priya Raman", updated: 4 },
  { id: "T-317", title: "Can't add a second admin", status: "open", priority: "high", assignee: "Jonah Weiss", updated: 18 },
  { id: "T-316", title: "Invoice shows the old address", status: "pending", priority: "normal", assignee: "Priya Raman", updated: 42 },
  { id: "T-315", title: "Export misses archived projects", status: "open", priority: "normal", assignee: "Aiko Tanaka", updated: 65 },
  { id: "T-314", title: "SSO login loops on Safari", status: "open", priority: "urgent", assignee: "Jonah Weiss", updated: 90 },
  { id: "T-313", title: "Change the billing currency", status: "closed", priority: "low", assignee: "Aiko Tanaka", updated: 140 },
  { id: "T-312", title: "Webhook retries too often", status: "pending", priority: "high", assignee: "Luis Ferreira", updated: 210 },
  { id: "T-311", title: "Dark mode on the mobile app", status: "closed", priority: "low", assignee: "Luis Ferreira", updated: 380 },
  { id: "T-310", title: "Seats not freed after removal", status: "open", priority: "high", assignee: "Priya Raman", updated: 520 },
  { id: "T-309", title: "Typo in the welcome email", status: "closed", priority: "low", assignee: "Aiko Tanaka", updated: 900 },
];

const ticketCount = (key: "status" | "priority" | "assignee", value: string) => TICKETS.filter((t) => t[key] === value).length;
const PRIORITY_ORDER = ["urgent", "high", "normal", "low"];

const TICKET_FIELDS: FilterToolbarField[] = [
  {
    id: "status",
    label: "Status",
    options: ["open", "pending", "closed"].map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1), count: ticketCount("status", v) })),
  },
  {
    id: "priority",
    label: "Priority",
    icon: <Flag aria-hidden strokeWidth={1.75} />,
    options: PRIORITY_ORDER.map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1), count: ticketCount("priority", v) })),
  },
  {
    id: "assignee",
    label: "Assignee",
    icon: <UserRound aria-hidden strokeWidth={1.75} />,
    options: ["Aiko Tanaka", "Jonah Weiss", "Luis Ferreira", "Priya Raman"].map((v) => ({ value: v, label: v, count: ticketCount("assignee", v) })),
  },
];

const TICKET_SORTS = [
  { key: "updated", label: "Last reply" },
  { key: "priority", label: "Priority" },
  { key: "title", label: "Title" },
];

const TICKET_VIEWS: FilterToolbarView[] = [
  { value: "list", label: "List", icon: <List aria-hidden strokeWidth={1.75} /> },
  { value: "board", label: "Board", icon: <LayoutGrid aria-hidden strokeWidth={1.75} /> },
];

const ago = (minutes: number) => (minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`);

function FilterToolbarDemo() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterToolbarFilters>({ status: ["open"], priority: ["urgent", "high"] });
  const [sort, setSort] = useState<FilterToolbarSort | null>({ key: "updated", direction: "asc" });
  const [view, setView] = useState("list");

  const query = search.trim().toLowerCase();
  const results = TICKETS.filter(
    (t) =>
      (!query || `${t.id} ${t.title}`.toLowerCase().includes(query)) &&
      Object.entries(filters).every(([key, values]) => values.length === 0 || values.includes(t[key as "status" | "priority" | "assignee"])),
  ).sort((a, b) => {
    if (!sort) return 0;
    const by = sort.key === "priority" ? PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) : sort.key === "title" ? a.title.localeCompare(b.title) : a.updated - b.updated;
    return sort.direction === "asc" ? by : -by;
  });

  return (
    <div className={`${panel} flex flex-col gap-3`}>
      <FilterToolbar
        label="Ticket filters"
        searchPlaceholder="Search tickets"
        search={search}
        onSearchChange={setSearch}
        fields={TICKET_FIELDS}
        quickFilter="status"
        filters={filters}
        onFiltersChange={setFilters}
        sortOptions={TICKET_SORTS}
        sort={sort}
        onSortChange={setSort}
        views={TICKET_VIEWS}
        view={view}
        onViewChange={setView}
        resultCount={results.length}
        totalCount={TICKETS.length}
        itemLabel={{ one: "ticket", other: "tickets" }}
      />
      <ul className={view === "board" ? "grid grid-cols-1 gap-2 sm:grid-cols-2" : "flex flex-col divide-y divide-line-soft border-t border-line-soft"}>
        {results.map((t) => (
          <li key={t.id} className={view === "board" ? "rounded-nested bg-inset p-3" : "flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5"}>
            <span className="text-caption leading-4 tabular-nums text-ink-muted">{t.id}</span>
            <span className={`min-w-0 truncate text-label leading-5 text-ink ${view === "board" ? "mt-1 block" : "flex-1 basis-48"}`}>{t.title}</span>
            <span className={`text-caption leading-4 text-ink-muted ${view === "board" ? "mt-1 block" : "shrink-0"}`}>
              {t.assignee} · {ago(t.updated)}
            </span>
          </li>
        ))}
        {results.length === 0 && <li className="py-6 text-center text-label leading-5 text-ink-muted">No tickets match these filters.</li>}
      </ul>
    </div>
  );
}

// ─── JSON viewer ────────────────────────────────────────────────────────────────────────────────

const ORDER_EVENTS = ["created", "paid", "packed", "shipped"];

const ORDER_RESPONSE = {
  id: "ord_7Hq2LmX9",
  status: "fulfilled",
  livemode: false,
  total: 18450,
  currency: "usd",
  discount: null,
  customer: { id: "cus_41Ka", name: "Nadia Haddad", email: "nadia@ferncrest.example", tags: ["wholesale", "net-30"] },
  items: [
    { sku: "MUG-12-OAT", name: "Stoneware mug, oat", quantity: 24, unit_price: 450 },
    { sku: "BWL-08-SLT", name: "Serving bowl, slate", quantity: 6, unit_price: 1280 },
    { sku: "PLT-10-CHK", name: "Dinner plate, chalk", quantity: 12, unit_price: 0, gift: true },
  ],
  shipping: {
    carrier: "Parcelwise",
    tracking: "PW 4410 2286 19",
    address: { line1: "18 Harbour Row", city: "Portsmouth", postal_code: "PO1 3AX", country: "GB" },
  },
  metadata: { source: "storefront", "campaign id": "winter-26" },
  // 64 events: more than one page, so the array ends in a "Show more" row.
  events: Array.from({ length: 64 }, (_, i) => ({
    seq: i + 1,
    type: ORDER_EVENTS[i % ORDER_EVENTS.length],
    at: `2026-12-09T${String(8 + Math.floor(i / 6)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
  })),
};

function JsonViewerDemo() {
  const [copied, setCopied] = useState<JsonViewerCopyDetail | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <JsonViewer
        data={ORDER_RESPONSE}
        rootName="order"
        label="Order response"
        defaultExpanded={["order", "order.customer", "order.items"]}
        maxHeight={360}
        onCopy={setCopied}
      />
      <p className="text-label leading-5 text-ink-muted">
        {copied ? `Copied the ${copied.kind} of ${copied.path}` : "Pick a row, then copy its value or path, or press ⌘C / Ctrl+C."}
      </p>
    </div>
  );
}

// ─── Tree table ─────────────────────────────────────────────────────────────────────────────────

interface BudgetLine {
  name: string;
  owner: string;
  budget: number;
  spent: number;
}

const BUDGET: TreeTableRow<BudgetLine>[] = [
  {
    id: "product",
    data: { name: "Product", owner: "Mara Okafor", budget: 184000, spent: 121500 },
    children: [
      {
        id: "design",
        data: { name: "Design", owner: "Aiko Tanaka", budget: 52000, spent: 38900 },
        children: [
          { id: "research", data: { name: "User research", owner: "Aiko Tanaka", budget: 18000, spent: 15200 } },
          { id: "design-system", data: { name: "Design system", owner: "Luis Ferreira", budget: 34000, spent: 23700 } },
        ],
      },
      {
        id: "engineering",
        data: { name: "Engineering", owner: "Jonah Weiss", budget: 132000, spent: 82600 },
        children: [
          { id: "api", data: { name: "Public API", owner: "Jonah Weiss", budget: 58000, spent: 41300 } },
          { id: "web", data: { name: "Web app", owner: "Priya Raman", budget: 46000, spent: 27900 } },
          { id: "mobile", data: { name: "Mobile app", owner: "Tomas Lindqvist", budget: 28000, spent: 13400 } },
        ],
      },
    ],
  },
  {
    id: "marketing",
    data: { name: "Marketing", owner: "Nadia Haddad", budget: 96000, spent: 71200 },
    children: [
      { id: "campaigns", data: { name: "Paid campaigns", owner: "Nadia Haddad", budget: 54000, spent: 47800 } },
      { id: "events", data: { name: "Events", owner: "Luis Ferreira", budget: 30000, spent: 18100 } },
      { id: "content", data: { name: "Content", owner: "Priya Raman", budget: 12000, spent: 5300 } },
    ],
  },
  { id: "operations", data: { name: "Operations", owner: "Tomas Lindqvist", budget: 41000, spent: 29800 } },
];

const BUDGET_COLUMNS: TreeTableColumn<BudgetLine>[] = [
  { key: "name", header: "Team", sortable: true, width: "minmax(180px, 2fr)" },
  { key: "owner", header: "Owner", hideBelow: 600 },
  { key: "budget", header: "Budget", numeric: true, sortable: true, width: 104, cell: (row) => usd0.format(row.budget) },
  { key: "spent", header: "Spent", numeric: true, sortable: true, width: 104, cell: (row) => usd0.format(row.spent) },
  {
    key: "used",
    header: "Used",
    numeric: true,
    width: 72,
    hideBelow: 480,
    sortValue: (row) => row.spent / row.budget,
    cell: (row) => <span className="text-ink-muted">{Math.round((row.spent / row.budget) * 100)}%</span>,
  },
];

function TreeTableDemo() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="flex w-full flex-col gap-3">
      <TreeTable
        label="Budget by team"
        rows={BUDGET}
        columns={BUDGET_COLUMNS}
        defaultExpanded={["product", "engineering"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        minWidth={420}
      />
      <p className="text-label leading-5 text-ink-muted">{selected.length ? `${selected.length} lines selected` : "Select lines to compare them. Arrow keys move and open rows."}</p>
    </div>
  );
}

export const dataDisplayDemos: Demo[] = [
  {
    slug: "audio-player",
    name: "Audio player",
    category: "data-display",
    origin: "ported",
    summary: "Plays short recordings like calls and voice notes, with a waveform you can click or drag to seek.",
    keywords: ["audio", "waveform", "voice note", "call recording", "media player", "playback", "seek"],
    render: () => <AudioPlayerDemo />,
  },
  {
    slug: "avatar",
    name: "Avatar",
    category: "data-display",
    origin: "ported",
    summary: "A person's photo or initial, or a workspace logo, with an optional presence dot and a grouped form.",
    keywords: ["avatar", "profile picture", "user image", "initials", "presence", "online status"],
    render: () => <AvatarDemo />,
  },
  {
    slug: "avatar-stack",
    name: "Avatar stack",
    category: "data-display",
    origin: "ported",
    summary: "Overlapping faces for the people on a page, with name tags on hover and a count for the rest.",
    keywords: ["avatar group", "facepile", "collaborators", "people", "overlapping avatars", "members"],
    render: () => <AvatarStackDemo />,
  },
  {
    slug: "brand-mark",
    name: "Brand mark",
    category: "data-display",
    origin: "ported",
    summary: "Shows a company or tool's logo from your own set, and a neutral letter tile when you haven't added one.",
    keywords: ["logo", "company logo", "integration icon", "app icon", "brand", "letter tile"],
    render: () => <BrandMarkDemo />,
  },
  {
    slug: "code-block",
    name: "Code block",
    category: "data-display",
    origin: "ported",
    summary: "Displays code with light syntax colour, line numbers, highlighted lines, language tabs and a copy button.",
    keywords: ["code", "syntax highlighting", "snippet", "pre", "line numbers", "copy code", "language tabs"],
    span: "wide",
    render: () => <CodeBlockDemo />,
  },
  {
    slug: "kbd",
    name: "Kbd",
    category: "data-display",
    origin: "ported",
    summary: "Draws keys and shortcuts, and can show a key held down as the person presses it.",
    keywords: ["keyboard shortcut", "kbd", "hotkey", "key cap", "keys"],
    render: () => <KbdDemo />,
  },
  {
    slug: "leaderboard",
    name: "Leaderboard",
    category: "data-display",
    origin: "ported",
    summary: "Ranks people by score for a chosen period, shows who moved, and keeps your own row in sight.",
    keywords: ["ranking", "top performers", "scoreboard", "standings", "sales leaderboard", "gamification"],
    render: () => <LeaderboardDemo />,
  },
  {
    slug: "rolling-number",
    name: "Rolling number",
    category: "data-display",
    origin: "ported",
    summary: "A figure that counts or rolls its digits to a new value, counts up in view, can hide behind dots, and shows the change in a chip.",
    keywords: ["animated number", "counter", "odometer", "number ticker", "count up", "delta chip", "digit roll", "animated counter", "hide balance", "masked number"],
    render: () => <RollingNumberDemo />,
  },
  {
    slug: "sortable-list",
    name: "Sortable list",
    category: "data-display",
    origin: "ported",
    summary: "A list people can put in their own order by dragging or with the keyboard, and remove rows from.",
    keywords: ["drag and drop", "reorder", "sortable", "draggable list", "priority list", "dnd"],
    render: () => <SortableListDemo />,
  },
  {
    slug: "stat-card",
    name: "Stat card",
    category: "data-display",
    origin: "ported",
    summary: "One headline number with its change and a small trend line you can scrub point by point.",
    keywords: ["KPI card", "metric", "stat", "sparkline", "trend", "dashboard tile"],
    span: "wide",
    render: () => <StatCardDemo />,
  },
  {
    slug: "timeline",
    name: "Timeline",
    category: "data-display",
    origin: "ported",
    summary: "A record's history as dated events, grouped by day, with attachments and a fold for older entries.",
    keywords: ["activity feed", "history", "audit log", "events", "changelog", "feed"],
    render: () => <TimelineDemo />,
  },
  {
    slug: "data-table",
    name: "Data table",
    category: "data-display",
    origin: "ported",
    summary: "A table of records with sortable columns, row selection, a sticky header, loading and empty states, and a footer for pagination.",
    keywords: ["table", "data grid", "datagrid", "sortable table", "TanStack table", "records", "rows", "select rows"],
    span: "full",
    render: () => <DataTableDemo />,
  },
  {
    slug: "filter-toolbar",
    name: "Filter toolbar",
    category: "data-display",
    origin: "ported",
    summary: "The bar above a list or table with search, filter chips, an add-filter menu, sort and view controls and a result count.",
    keywords: ["filter bar", "filters", "faceted search", "search and filter", "query builder", "table toolbar", "sort menu"],
    span: "full",
    render: () => <FilterToolbarDemo />,
  },
  {
    slug: "json-viewer",
    name: "JSON viewer",
    category: "data-display",
    origin: "ported",
    summary: "A collapsible tree of a JSON value with search, values coloured by type, long arrays folded into pages, and copy value or path.",
    keywords: ["json tree", "object inspector", "api response viewer", "react-json-view", "json explorer", "payload viewer"],
    span: "wide",
    render: () => <JsonViewerDemo />,
  },
  {
    slug: "tree-table",
    name: "Tree table",
    category: "data-display",
    origin: "ported",
    summary: "A table whose rows nest, with expand and collapse, indentation guides, sorting within each level and selection that cascades.",
    keywords: ["treegrid", "tree grid", "nested table", "hierarchical table", "expandable rows", "folder table", "outline"],
    span: "full",
    render: () => <TreeTableDemo />,
  },
];
