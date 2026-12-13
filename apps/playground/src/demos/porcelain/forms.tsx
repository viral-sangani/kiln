import {
  BillingToggle,
  BillingTogglePrice,
  Button,
  MorphSelect,
  type BillingToggleOption,
  type MorphSelectGroup,
  type MorphSelectOption,
} from "@kiln/ui/porcelain";
import { Check, CircleCheck, CircleX, Mail, PenLine, Timer } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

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

function MorphSelectDemo() {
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

/* Billing toggle: a plan card whose price counts down when the yearly period is picked, with the old price struck
   through and the savings note rewording itself. */

const PERIODS: BillingToggleOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: "Save $72" },
];

const STUDIO_PRICE: Record<string, { amount: number; was?: number; period: string; note: string }> = {
  monthly: { amount: 30, period: "per month", note: "Billed every month. Cancel any time." },
  yearly: { amount: 24, was: 30, period: "per month, billed yearly", note: "Billed $288 once a year." },
};

const STUDIO_FEATURES = ["Up to 5 editors", "Unlimited client workspaces", "Version history for 90 days"];

function BillingToggleDemo() {
  const [period, setPeriod] = useState("yearly");
  const price = STUDIO_PRICE[period];
  return (
    <div className="flex w-full max-w-sm flex-col gap-5 rounded-menu bg-panel p-5 shadow-control">
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-title-sm font-medium text-ink">Studio</p>
          <p className="text-label text-ink-muted">For small teams doing client work.</p>
        </div>
        <BillingToggle fullWidth value={period} onValueChange={setPeriod} options={PERIODS} />
      </div>
      <div className="flex flex-col gap-1">
        <BillingTogglePrice amount={price.amount} was={price.was} period={price.period} />
        <p className="text-label text-ink-muted">{price.note}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {STUDIO_FEATURES.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-body text-ink">
            <Check aria-hidden size={16} className="shrink-0 text-signal-ink" />
            {feature}
          </li>
        ))}
      </ul>
      <Button>Start a 14-day trial</Button>
    </div>
  );
}

export const formsDemos: Demo[] = [
  {
    slug: "morph-select",
    name: "Morph select",
    category: "choice",
    origin: "ported",
    summary: "A select whose closed field grows into its own list in place, with search once the list gets long.",
    keywords: ["select", "dropdown", "morphing select", "expanding picker", "listbox", "animated select", "searchable select"],
    render: () => <MorphSelectDemo />,
  },
  {
    slug: "billing-toggle",
    name: "Billing toggle",
    category: "choice",
    origin: "ported",
    summary: "A Monthly and Yearly switch for pricing, with a savings note and a price that counts to its new amount.",
    keywords: ["pricing toggle", "monthly yearly", "annual billing", "billing period", "plan price", "subscription switch"],
    render: () => <BillingToggleDemo />,
  },
];
