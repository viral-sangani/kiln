/* The same scene as Kiln's input demo, built from the UI Stacks original. */
import { Input } from "../components/text-entry/input";
import { Mail } from "lucide-react";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default function InputDemo() {
  const [email, setEmail] = useState("dana.whitfield@example.com");
  const [left, setLeft] = useState(false);
  const [rate, setRate] = useState("85");
  const emailOk = EMAIL.test(email);
  const hourly = Number.parseFloat(rate);
  const weekly = Number.isFinite(hourly) ? hourly * 40 : 0;
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-4">
      <Input
        label="Work email"
        type="email"
        autoComplete="email"
        placeholder="name@company.com"
        leadingIcon={<Mail />}
        clearable
        value={email}
        onValueChange={setEmail}
        onBlur={() => setLeft(true)}
        validation={emailOk ? "success" : "none"}
        error={left && email.length > 0 && !emailOk ? "Enter an email like name@company.com." : undefined}
        hint="Receipts go to this address."
      />
      <Input
        label="Hourly rate"
        variant="filled"
        inputMode="decimal"
        prefix="$"
        suffix="USD"
        value={rate}
        onValueChange={(v) => setRate(v.replace(/[^\d.]/g, ""))}
        hint={`${usd(weekly)} for a 40-hour week`}
      />
    </div>
  );
}
