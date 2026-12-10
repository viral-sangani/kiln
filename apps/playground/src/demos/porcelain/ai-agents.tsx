import { ApprovalRequest, Button, type ApprovalRequestProps, type ApprovalStatus } from "@kiln/ui/porcelain";
import { Mails, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  AgentActivity,
  FileDiff,
  TodoList,
  ToolCall,
  fileDiffLines,
  type AgentActivityStep,
  type FileDiffDecision,
  type TodoListItem,
  type ToolCallStatus,
} from "@kiln/ui/porcelain";
import { ArrowRight, Play } from "lucide-react";
import { useEffect } from "react";
import type { Demo } from "../types";

/* Approval request: a bookkeeping agent asks before it acts. Pick a low or a high risk request, answer it on the card,
   then ask again to see it arrive fresh. */

type RequestKind = "reminders" | "payment";

const REQUESTS: Record<RequestKind, Omit<ApprovalRequestProps, "status" | "defaultStatus" | "onApprove" | "onDeny">> = {
  reminders: {
    overline: "Ledger assistant · Billing",
    title: "Send 14 payment reminders",
    description: "These customers are more than 30 days overdue. Each one gets the friendly reminder with their open invoices attached.",
    risk: "low",
    expiry: "Expires in 9 min",
    icon: <Mails size={20} strokeWidth={1.5} />,
    details: [
      { label: "Tool", value: "email.send_batch", mono: true },
      { label: "Recipients", value: "14 customers" },
      { label: "Template", value: "Friendly reminder" },
    ],
  },
  payment: {
    overline: "Ledger assistant · Payments",
    title: "Pay Juniper Row Freight $4,820.00",
    description: "Invoice JR-2291 for November shipping is due today. It matches the purchase order and both delivery receipts.",
    warning: "A payment can't be pulled back once it's sent.",
    risk: "high",
    expiry: "Expires in 4 min",
    details: [
      { label: "Tool", value: "payments.create", mono: true },
      { label: "Payee", value: "Juniper Row Freight" },
      { label: "Amount", value: "$4,820.00" },
      { label: "From", value: "Operating account ending 6402" },
    ],
  },
};

function ApprovalRequestDemo() {
  const [kind, setKind] = useState<RequestKind>("reminders");
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  // A new round remounts the card, so it arrives again with its entrance.
  const [round, setRound] = useState(0);
  const ask = (next: RequestKind) => {
    setKind(next);
    setStatus("pending");
    setRound((r) => r + 1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ApprovalRequest
        key={`${kind}-${round}`}
        {...REQUESTS[kind]}
        status={status}
        onApprove={(scope) => setStatus(scope === "always" ? "always" : "approved")}
        onDeny={() => setStatus("denied")}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant={kind === "reminders" ? "secondary" : "ghost"} aria-pressed={kind === "reminders"} onClick={() => ask("reminders")}>
          Low risk request
        </Button>
        <Button size="sm" variant={kind === "payment" ? "secondary" : "ghost"} aria-pressed={kind === "payment"} onClick={() => ask("payment")}>
          High risk request
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} disabled={status === "pending"} onClick={() => ask(kind)}>
          Ask again
        </Button>
      </div>
    </div>
  );
}

/* Tool call: three calls from a support agent's turn. Run the tests again to watch the log stream in and the call
   fold away when it passes; the failed request can be run again too. */

const ORDER_ARGS = { orderId: "ORD-48213", include: ["items", "shipping"] };
const ORDER_RESULT = { id: "ORD-48213", status: "shipped", carrier: "Parcelway", eta: "2026-12-14", items: 3, total: 128.4 };
const TEST_LOG = [
  "$ pnpm test checkout",
  " ✓ cart totals (12 tests) 84ms",
  " ✓ promo codes (7 tests) 41ms",
  " ✓ shipping rules (9 tests) 63ms",
  "",
  " Test files  3 passed (3)",
  "      Tests  28 passed (28)",
];
const TRACKING_PAGE = "Parcelway tracking · ORD-48213\nIn transit: left the Reno sorting centre at 06:12.\nExpected delivery: Monday 14 December.";

function ToolCallDemo() {
  const [tests, setTests] = useState<{ status: ToolCallStatus; lines: number }>({ status: "done", lines: TEST_LOG.length });
  const [tracking, setTracking] = useState<ToolCallStatus>("failed");
  // The test run prints a line at a time, then passes.
  useEffect(() => {
    if (tests.status !== "running") return;
    const timer = setTimeout(() => setTests((t) => (t.lines < TEST_LOG.length ? { ...t, lines: t.lines + 1 } : { ...t, status: "done" })), 450);
    return () => clearTimeout(timer);
  }, [tests]);
  // This time the tracking page answers.
  useEffect(() => {
    if (tracking !== "running") return;
    const timer = setTimeout(() => setTracking("done"), 1600);
    return () => clearTimeout(timer);
  }, [tracking]);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <ToolCall name="orders.lookup" title="Look up order ORD-48213" kind="request" duration={640} args={ORDER_ARGS} result={ORDER_RESULT} />
      <ToolCall
        name="shell"
        title="Run the checkout tests"
        kind="terminal"
        status={tests.status}
        duration={tests.status === "done" ? 3150 : undefined}
        result={TEST_LOG.slice(0, tests.lines).join("\n")}
        resultFormat="terminal"
        onRetry={() => setTests({ status: "running", lines: 1 })}
      />
      <ToolCall
        name="web.fetch"
        title="Read the tracking page"
        kind="search"
        status={tracking}
        duration={tracking === "failed" ? 5000 : tracking === "done" ? 1600 : undefined}
        args={{ url: "https://track.parcelway.example/ORD-48213" }}
        result={tracking === "done" ? TRACKING_PAGE : undefined}
        error="The request timed out after 5s."
        onRetry={() => setTracking("running")}
      />
    </div>
  );
}

/* File diff: an agent's edit to the shipping rules, waiting for review. Accept or reject it, or replay the edit to
   watch it stream in. The unchanged middle of the file is folded. */

const PRICING_DIFF = `--- a/src/lib/pricing.ts
+++ b/src/lib/pricing.ts
@@ -1,24 +1,26 @@
 import { roundCents } from "./money";
 import type { Cart, Plan } from "./types";

 const TAX_RATE = 0.08;
-const FREE_SHIPPING_OVER = 50;
+const FREE_SHIPPING_OVER = 75;
+const SHIPPING_FLAT = 6.5;

 export function subtotal(cart: Cart) {
   return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
 }

 export function tax(cart: Cart) {
   return roundCents(subtotal(cart) * TAX_RATE);
 }

 export function discount(cart: Cart, plan: Plan) {
   if (plan.tier === "free") return 0;
   return roundCents(subtotal(cart) * plan.discount);
 }

 export function shipping(cart: Cart) {
-  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : 5;
+  if (cart.items.length === 0) return 0;
+  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
 }`;
const PRICING_LINES = fileDiffLines(PRICING_DIFF);

function FileDiffDemo() {
  const [shown, setShown] = useState(PRICING_LINES.length);
  const [decision, setDecision] = useState<FileDiffDecision>("pending");
  const streaming = shown < PRICING_LINES.length;
  // While replaying, the agent writes a line every 60ms.
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setShown((n) => n + 1), 60);
    return () => clearTimeout(timer);
  }, [streaming, shown]);
  const replay = () => {
    setDecision("pending");
    setShown(1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <FileDiff
        file="src/lib/pricing.ts"
        lines={PRICING_LINES.slice(0, shown)}
        status={streaming ? "streaming" : "complete"}
        decision={decision}
        onDecisionChange={setDecision}
        note="Raises the free shipping threshold to $75 and stops charging shipping on an empty cart."
      />
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={replay}>
        Replay the edit
      </Button>
    </div>
  );
}

/* Agent activity: a coding agent's run, one step at a time. Play it to watch each step start and finish; when the
   run ends the list folds into one line you can open again. */

const RUN_STEPS: AgentActivityStep[] = [
  {
    id: "plan",
    kind: "thinking",
    label: "Planned the change",
    duration: 1800,
    detail: "Free shipping should start at $75, and an empty cart should never be charged for shipping.",
  },
  {
    id: "search",
    kind: "searching",
    label: "Searched the code for",
    target: "FREE_SHIPPING_OVER",
    duration: 900,
    detail: "3 matches: src/lib/pricing.ts, src/lib/pricing.test.ts and docs/pricing.md",
  },
  { id: "read", kind: "reading", label: "Read", target: "src/lib/pricing.ts", duration: 600 },
  { id: "edit", kind: "editing", label: "Edited", target: "src/lib/pricing.ts", additions: 4, deletions: 2, duration: 1500 },
  { id: "test", kind: "running", label: "Ran", target: "pnpm test pricing", duration: 2600, detail: "28 tests passed in 3 files." },
];
const RUN_TIME = RUN_STEPS.reduce((sum, step) => sum + (step.duration ?? 0), 0);

function AgentActivityDemo() {
  // How many steps have finished; each running step takes as long as its duration.
  const [finished, setFinished] = useState(RUN_STEPS.length);
  const working = finished < RUN_STEPS.length;
  useEffect(() => {
    if (!working) return;
    const timer = setTimeout(() => setFinished((n) => n + 1), RUN_STEPS[finished].duration);
    return () => clearTimeout(timer);
  }, [working, finished]);
  const steps = RUN_STEPS.slice(0, finished + 1).map(
    (step, i): AgentActivityStep => (i < finished ? { ...step, status: "done" } : { ...step, status: "running", duration: undefined }),
  );
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <AgentActivity steps={steps} duration={working ? undefined : RUN_TIME} defaultOpen />
      <Button size="sm" variant="secondary" leadingIcon={<Play />} onClick={() => setFinished(0)}>
        {working ? "Start over" : "Play the run"}
      </Button>
    </div>
  );
}

/* Todo list: an agent's plan for a dark mode feature. Step through it to see tasks start, finish and get skipped;
   once everything is done the list folds away. */

const PLAN: { id: string; title: string; skip?: boolean }[] = [
  { id: "tokens", title: "Add dark colour tokens" },
  { id: "toggle", title: "Build the theme toggle" },
  { id: "persist", title: "Remember the choice across visits" },
  { id: "system", title: "Follow the system setting by default" },
  { id: "screens", title: "Update the screenshots in the docs", skip: true },
  { id: "tests", title: "Test both modes" },
];

/** The plan after `step` tasks: those are finished (or skipped), the next one is in progress, the rest wait. */
const planAt = (step: number): TodoListItem[] =>
  PLAN.map(({ id, title, skip }, i) => ({
    id,
    title,
    status: i < step ? (skip ? "skipped" : "done") : i === step ? "in-progress" : "pending",
    detail: skip && i < step ? "The docs build makes new screenshots on its own." : undefined,
  }));

function TodoListDemo() {
  const [step, setStep] = useState(2);
  const finished = step >= PLAN.length;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <TodoList title="Dark mode" items={planAt(step)} />
      <Button
        size="sm"
        variant="secondary"
        leadingIcon={finished ? <RotateCcw /> : undefined}
        trailingIcon={finished ? undefined : <ArrowRight />}
        onClick={() => setStep(finished ? 0 : step + 1)}
      >
        {finished ? "Start over" : "Next task"}
      </Button>
    </div>
  );
}

export const aiAgentsDemos: Demo[] = [
  {
    slug: "approval-request",
    name: "Approval request",
    category: "ai-agents",
    origin: "ported",
    summary: "Asks a person to allow or deny an action an AI agent wants to take, with its risk and the details.",
    keywords: ["human in the loop", "permission prompt", "tool call approval", "consent", "allow or deny", "agent action", "risk level"],
    span: "wide",
    render: () => <ApprovalRequestDemo />,
  },
  {
    slug: "tool-call",
    name: "Tool call",
    category: "ai-agents",
    origin: "ported",
    summary: "One call an AI agent makes to a tool, with its status and timing, and its arguments and result folded underneath.",
    keywords: ["function call", "tool result", "tool use", "MCP call", "terminal output", "agent step", "collapsible log"],
    span: "wide",
    render: () => <ToolCallDemo />,
  },
  {
    slug: "file-diff",
    name: "File diff",
    category: "ai-agents",
    origin: "ported",
    summary: "An agent's change to one file as a unified diff, with line numbers, folded unchanged lines and accept or reject.",
    keywords: ["code diff", "unified diff", "code review", "patch", "changes", "git diff", "accept changes", "edit preview"],
    span: "wide",
    render: () => <FileDiffDemo />,
  },
  {
    slug: "agent-activity",
    name: "Agent activity",
    category: "ai-agents",
    origin: "ported",
    summary: "What an AI agent is doing, step by step and as it happens, that folds into a one-line summary when the run ends.",
    keywords: ["agent steps", "chain of thought", "run log", "activity feed", "agent progress", "working indicator", "trace"],
    span: "wide",
    render: () => <AgentActivityDemo />,
  },
  {
    slug: "todo-list",
    name: "Todo list",
    category: "ai-agents",
    origin: "ported",
    summary: "An agent's plan as a checklist whose tasks move from to do to in progress to done, with a running count.",
    keywords: ["task list", "agent plan", "checklist", "progress steps", "plan of action", "to-do", "task tracker"],
    render: () => <TodoListDemo />,
  },
];
