"use client";

import { CurrencyInput } from "@kilnui/react/porcelain";
import { useState } from "react";

const PARTS = 86.4;

export default function CurrencyInputDemo() {
  const [labour, setLabour] = useState<number | null>(65);
  const [currency, setCurrency] = useState("EUR");
  const money = (n: number) => n.toLocaleString("en-IE", { style: "currency", currency });
  return (
    <CurrencyInput
      label="Labour for this repair"
      name="labour"
      currencyName="currency"
      locale="en-IE"
      value={labour}
      onValueChange={setLabour}
      currency={currency}
      onCurrencyChange={setCurrency}
      error={labour !== null && labour < 0 ? "Labour can’t be below zero. Take a discount off the total instead." : undefined}
      hint={labour === null ? "What the mechanic’s time costs, before parts." : `With ${money(PARTS)} in parts, the quote is ${money(PARTS + labour)}.`}
    />
  );
}
