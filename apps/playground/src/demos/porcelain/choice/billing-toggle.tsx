"use client";

import { BillingToggle, BillingTogglePrice, Button, type BillingToggleOption } from "@kilnui/react/porcelain";
import { Check } from "lucide-react";
import { useState } from "react";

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

export default function BillingToggleDemo() {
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
