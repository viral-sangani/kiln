"use client";

import { Button, ChipInput, type ChipInputSuggestion } from "@kilnui/react/porcelain";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const CUSTOMERS: ChipInputSuggestion[] = [
  { value: "ines.duarte@example.com", label: "Ines Duarte" },
  { value: "oskar.lind@example.com", label: "Oskar Lind" },
  { value: "amara.obi@example.com", label: "Amara Obi" },
  { value: "theo.marchetti@example.com", label: "Theo Marchetti" },
  { value: "yuki.sato@example.com", label: "Yuki Sato" },
  { value: "noor.haddad@example.com", label: "Noor Haddad" },
];

export default function ChipInputDemo() {
  const [people, setPeople] = useState(["ines.duarte@example.com", "oskar.lind@example.com"]);
  const [sent, setSent] = useState(0);
  const bad = people.filter((p) => !EMAIL.test(p)).length;
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <ChipInput
        label="Tell when the bikes are ready"
        value={people}
        onValueChange={(next) => {
          setPeople(next);
          setSent(0);
        }}
        suggestions={CUSTOMERS}
        placeholder="Customer name or email"
        hint="Press Enter or a comma after each one, or paste a list."
        error={bad > 0 ? `Fix or remove ${bad === 1 ? "the address" : "the addresses"} in red.` : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {sent > 0 ? `Sent ${count(sent, "pickup email", "pickup emails")}` : `${count(people.length, "customer", "customers")} will be told`}
        </p>
        <Button
          size="sm"
          disabled={people.length === 0 || bad > 0}
          onClick={() => {
            setSent(people.length);
            setPeople([]);
          }}
        >
          Send
        </Button>
      </div>
    </div>
  );
}
