"use client";

import { CtaBanner, SegmentedControl } from "@kilnui/react/porcelain";
import { useState } from "react";

const CTA_ALIGNS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
];

export default function CtaBannerDemo() {
  const [align, setAlign] = useState<"start" | "center">("start");
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Banner alignment" size="sm" options={CTA_ALIGNS} value={align} onValueChange={(next) => setAlign(next as "start" | "center")} />
      <CtaBanner
        align={align}
        eyebrow="Baked on Saturday morning"
        title="Order by Friday, collect it warm"
        description="Sourdough, rye and cinnamon knots, waiting at the shop with your name on the bag."
        primary={{ label: "Order for Saturday", onClick: () => setNote("Your basket is open. Orders close on Friday at 6 pm.") }}
        secondary={{ label: "See this week's bread", onClick: () => setNote("This week: white sourdough, dark rye, spelt and seeds.") }}
        note={align === "center" ? "Collection from 8 am at the shop on Mill Lane" : undefined}
      />
      <p role="status" className="min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}
