"use client";

import { SlideToConfirm } from "@kilnui/react/porcelain";
import { useState } from "react";

const BASKET = [
  { item: "Gnocchi kit for two", price: "$14.50" },
  { item: "Sage, 1 bunch", price: "$2.20" },
  { item: "Parmigiano Reggiano, 200 g", price: "$9.80" },
];

export default function SlideToConfirmDemo() {
  const [ordered, setOrdered] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <ul className="flex flex-col gap-1">
        {BASKET.map((b) => (
          <li key={b.item} className="flex justify-between text-label">
            <span className="text-ink">{b.item}</span>
            <span className="tabular-nums text-ink-muted">{b.price}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t border-line pt-2 text-body font-medium text-ink">
        <span>Total, delivered Thursday</span>
        <span className="tabular-nums">$26.50</span>
      </p>
      <SlideToConfirm label="Slide to order" completeLabel="Ordered" onComplete={() => setOrdered(true)} />
      <p role="status" className="min-h-4 text-caption text-ink-muted">
        {ordered ? "Order placed. We’ll text you when it’s on the way." : ""}
      </p>
    </div>
  );
}
