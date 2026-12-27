"use client";

import { MorphSelect, type MorphSelectGroup, type MorphSelectOption } from "@kiln/ui/porcelain";
import { CircleCheck, CircleX, Mail, PenLine, Timer } from "lucide-react";
import { useState } from "react";

/* Morph select: an invoice's status, a short list that opens in place, and its currency, a long grouped list with a
   search field. The surface floats over what is below it, so the demo leaves room for it. */
const INVOICE_STATUSES: MorphSelectOption[] = [
  { value: "draft", label: "Draft", icon: <PenLine /> },
  { value: "scheduled", label: "Scheduled", icon: <Timer />, meta: "Jan 2" },
  { value: "sent", label: "Sent", icon: <Mail /> },
  { value: "paid", label: "Paid", icon: <CircleCheck /> },
  { value: "void", label: "Void", icon: <CircleX /> },
];

const CURRENCIES: MorphSelectGroup[] = [
  {
    label: "Common",
    options: [
      { value: "USD", label: "US dollar", meta: "USD", keywords: "United States America" },
      { value: "EUR", label: "Euro", meta: "EUR", keywords: "Europe Germany France Spain Italy Netherlands" },
      { value: "GBP", label: "British pound", meta: "GBP", keywords: "United Kingdom sterling" },
      { value: "JPY", label: "Japanese yen", meta: "JPY", keywords: "Japan" },
    ],
  },
  {
    label: "More currencies",
    options: [
      { value: "AUD", label: "Australian dollar", meta: "AUD", keywords: "Australia" },
      { value: "CAD", label: "Canadian dollar", meta: "CAD", keywords: "Canada" },
      { value: "CHF", label: "Swiss franc", meta: "CHF", keywords: "Switzerland" },
      { value: "DKK", label: "Danish krone", meta: "DKK", keywords: "Denmark" },
      { value: "INR", label: "Indian rupee", meta: "INR", keywords: "India" },
      { value: "MXN", label: "Mexican peso", meta: "MXN", keywords: "Mexico" },
      { value: "NZD", label: "New Zealand dollar", meta: "NZD", keywords: "New Zealand" },
      { value: "SEK", label: "Swedish krona", meta: "SEK", keywords: "Sweden" },
      { value: "SGD", label: "Singapore dollar", meta: "SGD", keywords: "Singapore" },
    ],
  },
];

const INVOICE_TOTAL = 4820;

export default function MorphSelectDemo() {
  const [status, setStatus] = useState("sent");
  const [currency, setCurrency] = useState("EUR");
  const total = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(INVOICE_TOTAL);
  return (
    <div className="flex min-h-[26rem] w-full max-w-md flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-body font-medium text-ink">Invoice INV-2041</p>
          <p className="truncate text-label text-ink-muted">Halden Studio, due in 14 days</p>
        </div>
        <p className="shrink-0 text-body font-medium tabular-nums text-ink">{total}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <MorphSelect label="Status" options={INVOICE_STATUSES} value={status} onValueChange={setStatus} />
        <MorphSelect
          label="Currency"
          align="end"
          options={CURRENCIES}
          value={currency}
          onValueChange={setCurrency}
          searchPlaceholder="Search currencies"
        />
      </div>
    </div>
  );
}
