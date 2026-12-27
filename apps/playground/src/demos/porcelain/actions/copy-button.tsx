"use client";

import { CopyButton } from "@kiln/ui/porcelain";
import { useState } from "react";

const TRANSFER = [
  { label: "Account name", shown: "Fernhill Design Co.", copy: "Fernhill Design Co." },
  { label: "Account number", shown: "4021 7763 9910", copy: "402177639910" },
  { label: "Routing number", shown: "110 492 817", copy: "110492817" },
  { label: "Reference", shown: "INV-2041", copy: "INV-2041" },
];

const ALL_DETAILS = TRANSFER.map((r) => `${r.label}: ${r.copy}`).join("\n");

export default function CopyButtonDemo() {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[340px] rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium text-ink">Pay by bank transfer</p>
      <p className="text-label text-ink-muted">$1,240.00 due by December 24</p>
      <dl className="mt-2 flex flex-col">
        {TRANSFER.map((r) => (
          <div key={r.label} className="flex h-9 items-center justify-between gap-3">
            <dt className="text-label text-ink-muted">{r.label}</dt>
            <dd className="flex items-center gap-1 text-label font-medium tabular-nums text-ink">
              {r.shown}
              <CopyButton size="sm" value={r.copy} aria-label={`Copy ${r.label.toLowerCase()}`} onCopy={() => setCopied(r.label)} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-3">
        <p role="status" className="text-caption text-ink-muted">
          {copied ? `${copied} copied` : "Add the reference so we can match your payment."}
        </p>
        <CopyButton variant="secondary" label="Copy all" value={ALL_DETAILS} onCopy={() => setCopied("All details")} />
      </div>
    </div>
  );
}
