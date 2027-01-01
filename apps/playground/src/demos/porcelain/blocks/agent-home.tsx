"use client";

import { useReduceMotion } from "@kilnui/react";
import { Avatar, type AccessRequestGrant } from "@kilnui/react/porcelain";
import { AgentHome, type AgentHomeApp, type AgentHomePayment } from "@kilnui/react/porcelain/blocks";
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
