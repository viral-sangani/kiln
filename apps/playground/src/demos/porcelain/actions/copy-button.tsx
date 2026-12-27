"use client";

import { CopyButton } from "@kilnui/react/porcelain";
import { useState } from "react";

const SHOPPING = [
  { item: "Potatoes, floury", amount: "800 g" },
  { item: "Tipo 00 flour", amount: "200 g" },
  { item: "Unsalted butter", amount: "90 g" },
  { item: "Sage", amount: "1 bunch" },
  { item: "Parmesan", amount: "40 g" },
];

const LINK = "https://recipes.example/r/brown-butter-gnocchi";
const LIST = SHOPPING.map((s) => `${s.amount} ${s.item}`).join("\n");

export default function CopyButtonDemo() {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[360px] rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium text-ink">Share this recipe</p>
      <div className="mt-2 flex h-9 items-center gap-1 rounded-control bg-inset ps-3 pe-1">
        <span className="min-w-0 flex-1 truncate font-mono text-caption text-ink-muted">{LINK}</span>
        <CopyButton size="sm" value={LINK} aria-label="Copy recipe link" onCopy={() => setCopied("Link")} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-label font-medium text-ink">Shopping list</p>
        <CopyButton variant="secondary" label="Copy list" copiedLabel="Copied" value={LIST} onCopy={() => setCopied("Shopping list")} />
      </div>
      <ul className="mt-1 flex flex-col">
        {SHOPPING.map((s) => (
          <li key={s.item} className="flex h-8 items-center justify-between text-label">
            <span className="text-ink">{s.item}</span>
            <span className="tabular-nums text-ink-muted">{s.amount}</span>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-2 min-h-4 text-caption text-ink-muted">
        {copied ? `${copied} copied` : ""}
      </p>
    </div>
  );
}
