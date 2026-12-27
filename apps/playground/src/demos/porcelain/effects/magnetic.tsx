"use client";

import { Button, Magnetic } from "@kiln/ui/porcelain";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

export default function MagneticDemo() {
  const [clicks, setClicks] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3 py-4">
      <Magnetic strength={0.25}>
        <Button size="lg" trailingIcon={<ArrowRight />} onClick={() => setClicks((n) => n + 1)}>
          Get started
        </Button>
      </Magnetic>
      <p className="text-caption text-ink-muted">{clicks === 0 ? "Move the pointer near the button" : `Started ${clicks} time${clicks === 1 ? "" : "s"}`}</p>
    </div>
  );
}
