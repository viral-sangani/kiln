/* The same scene as Kiln's currency-input demo, built from the UI Stacks original. */
import { CurrencyInput } from "../components/text-entry/currency-input";
import { useState } from "react";

export default function CurrencyInputDemo() {
  const [amount, setAmount] = useState<number | null>(1240);
  const [currency, setCurrency] = useState("USD");
  const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency });
  return (
    <CurrencyInput
      label="Monthly budget"
      value={amount}
      onValueChange={setAmount}
      currency={currency}
      onCurrencyChange={setCurrency}
      error={amount === 0 ? "Enter an amount above zero." : undefined}
      hint={amount === null ? "What the team plans to spend each month." : `That’s ${money(amount * 12)} a year.`}
    />
  );
}
