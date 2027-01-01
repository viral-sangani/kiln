"use client";

import { AccessRequest, Button, type AccessRequestGrant } from "@kilnui/react/porcelain";
import { Banknote, Eye, Leaf, Receipt, ShieldAlert } from "lucide-react";
import { useState } from "react";

/* A plant shop's assistant asks for the till. Seeing sales is needed; paying suppliers is on but limited; changing bank
   details is left off for the owner to decide. */
const SCOPES = [
  { id: "see-sales", label: "See sales and payouts", description: "Read only", icon: <Eye />, required: true },
  { id: "pay-suppliers", label: "Pay saved suppliers", description: "Up to $400 a day", icon: <Banknote /> },
  { id: "bank-details", label: "Change bank details", description: "Asks you every time", icon: <ShieldAlert /> },
];
const DURATIONS = [
  { value: "hour", label: "1 hour" },
  { value: "today", label: "Today" },
  { value: "always", label: "Always" },
];

export default function AccessRequestDemo() {
  const [answer, setAnswer] = useState<AccessRequestGrant | "denied" | null>(null);
  if (answer) {
    return (
      <div className="flex max-w-xs flex-col items-center gap-3 text-center">
        <p role="status" className="text-body leading-5 text-ink">
          {answer === "denied" ? "Juniper can't use Till." : `Juniper has ${answer.scopes.length} of ${SCOPES.length} permissions. Access lasts ${answer.duration === "hour" ? "one hour" : answer.duration === "today" ? "until tonight" : "until you revoke it"}.`}
        </p>
        <Button size="sm" variant="secondary" onClick={() => setAnswer(null)}>
          Ask again
        </Button>
      </div>
    );
  }
  return (
    <AccessRequest
      headingLevel={3}
      title="Let Juniper use Till?"
      description="You can change this any time in Apps."
      requester={
        <span className="grid size-14 place-items-center rounded-full bg-contrast text-on-contrast">
          <Leaf size={24} />
        </span>
      }
      resource={
        <span className="grid size-14 place-items-center rounded-nested text-spotlight" style={{ background: "oklch(0.72 0.18 42)" }}>
          <Receipt size={24} />
        </span>
      }
      scopes={SCOPES}
      defaultValue={["pay-suppliers"]}
      durations={DURATIONS}
      defaultDuration="today"
      onAllow={setAnswer}
      onDeny={() => setAnswer("denied")}
    />
  );
}
