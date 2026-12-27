"use client";

import { Button, Magnetic } from "@kilnui/react/porcelain";
import { ArrowRight } from "lucide-react";

/* Magnetic: the one call to action of an observatory's home page leans toward the pointer. */
export default function MagneticDemo() {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-6 text-center">
      <div>
        <p className="text-title font-semibold leading-7 tracking-[-0.01em] text-ink">Look through a real telescope</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">Open nights every Friday and Saturday, from £8.</p>
      </div>
      <Magnetic strength={0.3}>
        <Button size="lg" trailingIcon={<ArrowRight />}>
          Book a night
        </Button>
      </Magnetic>
    </div>
  );
}
