"use client";

import { useState } from "react";
import { JsonViewer, type JsonViewerCopyDetail } from "@kilnui/react/porcelain";

// ─── JSON viewer: the seed library's record for one seed lot ───────────────────────────────────
const LOAN_EVENTS = ["reserved", "lent", "reminded", "returned"];

const LOT_RESPONSE = {
  id: "lot_SL0612",
  variety: "Cherokee Purple",
  crop: "tomato",
  open_pollinated: true,
  harvest_year: 2026,
  packets: 64,
  seeds_per_packet: 25,
  isolation_m: 40,
  quarantine: null,
  grower: { id: "mem_118", name: "Wren Adeyemi", email: "wren@seedlibrary.example", tags: ["seed saver", "tomato steward"] },
  germination_tests: [
    { date: "2026-12-10", sown: 50, sprouted: 46, days: 7, temperature_c: 24 },
    { date: "2025-12-02", sown: 50, sprouted: 44, days: 8, temperature_c: 23 },
    { date: "2024-11-28", sown: 25, sprouted: 23, days: 7, temperature_c: 24, note: "Small sample; low stock" },
  ],
  storage: {
    room: "Seed vault",
    drawer: "T-4",
    conditions: { temperature_c: 8, relative_humidity: 0.32 },
  },
  metadata: { source: "intake-form", "donated at": "Autumn seed swap" },
  // 72 loan events: more than one page, so the array ends in a "Show more" row.
  loans: Array.from({ length: 72 }, (_, i) => ({
    seq: i + 1,
    type: LOAN_EVENTS[i % LOAN_EVENTS.length],
    at: `2026-${String(2 + Math.floor(i / 9)).padStart(2, "0")}-${String(1 + ((i * 3) % 28)).padStart(2, "0")}T10:00:00Z`,
  })),
};

export default function JsonViewerDemo() {
  const [copied, setCopied] = useState<JsonViewerCopyDetail | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <JsonViewer
        data={LOT_RESPONSE}
        rootName="lot"
        label="Seed lot record"
        defaultExpanded={["lot", "lot.grower", "lot.germination_tests"]}
        maxHeight={360}
        onCopy={setCopied}
      />
      <p className="text-label leading-5 text-ink-muted">
        {copied ? `Copied the ${copied.kind} of ${copied.path}` : "Pick a row, then copy its value or path, or press ⌘C / Ctrl+C."}
      </p>
    </div>
  );
}
