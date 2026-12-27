"use client";

import { useState } from "react";
import { JsonViewer, type JsonViewerCopyDetail } from "@kiln/ui/porcelain";

// ─── JSON viewer ────────────────────────────────────────────────────────────────────────────────
const ORDER_EVENTS = ["created", "paid", "packed", "shipped"];

const ORDER_RESPONSE = {
  id: "ord_7Hq2LmX9",
  status: "fulfilled",
  livemode: false,
  total: 18450,
  currency: "usd",
  discount: null,
  customer: { id: "cus_41Ka", name: "Nadia Haddad", email: "nadia@ferncrest.example", tags: ["wholesale", "net-30"] },
  items: [
    { sku: "MUG-12-OAT", name: "Stoneware mug, oat", quantity: 24, unit_price: 450 },
    { sku: "BWL-08-SLT", name: "Serving bowl, slate", quantity: 6, unit_price: 1280 },
    { sku: "PLT-10-CHK", name: "Dinner plate, chalk", quantity: 12, unit_price: 0, gift: true },
  ],
  shipping: {
    carrier: "Parcelwise",
    tracking: "PW 4410 2286 19",
    address: { line1: "18 Harbour Row", city: "Portsmouth", postal_code: "PO1 3AX", country: "GB" },
  },
  metadata: { source: "storefront", "campaign id": "winter-26" },
  // 64 events: more than one page, so the array ends in a "Show more" row.
  events: Array.from({ length: 64 }, (_, i) => ({
    seq: i + 1,
    type: ORDER_EVENTS[i % ORDER_EVENTS.length],
    at: `2026-12-09T${String(8 + Math.floor(i / 6)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
  })),
};

export default function JsonViewerDemo() {
  const [copied, setCopied] = useState<JsonViewerCopyDetail | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <JsonViewer
        data={ORDER_RESPONSE}
        rootName="order"
        label="Order response"
        defaultExpanded={["order", "order.customer", "order.items"]}
        maxHeight={360}
        onCopy={setCopied}
      />
      <p className="text-label leading-5 text-ink-muted">
        {copied ? `Copied the ${copied.kind} of ${copied.path}` : "Pick a row, then copy its value or path, or press ⌘C / Ctrl+C."}
      </p>
    </div>
  );
}
