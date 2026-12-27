"use client";

import { AddToCart } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Add to cart ────────────────────────────────────────────────────────────────────────────────
export default function AddToCartDemo() {
  const [quantity, setQuantity] = useState(0);
  return (
    <div className="flex w-full max-w-60 flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Stoneware mug, sand</p>
        <p className="text-caption text-ink-muted">$24.00 · {quantity === 0 ? "In stock" : `${quantity} in your cart`}</p>
      </div>
      {/* Adding turns the button into a quantity stepper; taking the last one out turns it back. */}
      <AddToCart quantity={quantity} onQuantityChange={setQuantity} max={12} quantityLabel="Mugs in cart" />
    </div>
  );
}
