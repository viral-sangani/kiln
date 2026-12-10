import { ApprovalRequest, Button, type ApprovalRequestProps, type ApprovalStatus } from "@kiln/ui/porcelain";
import { Mails, RotateCcw } from "lucide-react";
import { useState } from "react";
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
];
