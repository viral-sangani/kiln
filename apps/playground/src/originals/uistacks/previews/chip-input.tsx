/* The same scene as Kiln's chip-input demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { ChipInput, type ChipInputSuggestion } from "../components/text-entry/chip-input";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const TEAMMATES: ChipInputSuggestion[] = [
  { value: "maya.ortiz@example.com", label: "Maya Ortiz" },
  { value: "dana.whitfield@example.com", label: "Dana Whitfield" },
  { value: "marco.ruiz@example.com", label: "Marco Ruiz" },
  { value: "priya.raman@example.com", label: "Priya Raman" },
  { value: "lena.okafor@example.com", label: "Lena Okafor" },
  { value: "tomas.berg@example.com", label: "Tomás Berg" },
];

export default function ChipInputDemo() {
  const [people, setPeople] = useState(["maya.ortiz@example.com", "marco.ruiz@example.com"]);
  const [sent, setSent] = useState(0);
  const bad = people.filter((p) => !EMAIL.test(p)).length;
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <ChipInput
        label="Invite to Q3 planning"
        value={people}
        onValueChange={(next) => {
          setPeople(next);
          setSent(0);
        }}
        suggestions={TEAMMATES}
        placeholder="Name or email"
        hint="Press Enter or a comma after each one, or paste a list."
        error={bad > 0 ? `Fix or remove ${bad === 1 ? "the address" : "the addresses"} in red.` : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-[13px] text-fg-muted">
          {sent > 0 ? `Sent ${count(sent, "invite", "invites")}` : `${count(people.length, "person", "people")} will be invited`}
        </p>
        <Button
          size="sm"
          disabled={people.length === 0 || bad > 0}
          onClick={() => {
            setSent(people.length);
            setPeople([]);
          }}
        >
          Send invites
        </Button>
      </div>
    </div>
  );
}
