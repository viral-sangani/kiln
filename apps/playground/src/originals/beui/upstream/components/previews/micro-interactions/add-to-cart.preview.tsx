// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/add-to-cart.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { AddToCart } from "../../motion/add-to-cart";
import { useAutoplay } from "./autoplay";

// Into the cart, up to three, and back out again.
const SEQUENCE = [1, 2, 3, 2, 1, 0];

export function AddToCartPreview() {
  const [step, setStep] = useState(-1);
  const stage = useAutoplay(() => setStep((value) => (value + 1) % SEQUENCE.length), 1400);
  const quantity = step < 0 ? 0 : SEQUENCE[step];

  return (
    <div {...stage}>
      <AddToCart
        sound
        quantity={quantity}
        onQuantityChange={(next) => {
          // A click hands control back to the closest step in the loop.
          const index = SEQUENCE.indexOf(next);
          setStep(index === -1 ? step : index);
        }}
      />
    </div>
  );
}
