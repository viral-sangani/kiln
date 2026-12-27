"use client";

import { AddToCart } from "@kiln/ui/porcelain";
import { useState } from "react";

export default function AddToCartDemo() {
  const [quantity, setQuantity] = useState(0);
  return (
    <div className="flex w-full max-w-64 flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Gnocchi kit for two</p>
        <p className="text-caption text-ink-muted">Potatoes, 00 flour, sage, parmesan · $14.50</p>
        <p className="text-caption text-ink-muted">{quantity === 0 ? "Delivered Thursday" : `${quantity} in your basket`}</p>
      </div>
      {/* Adding turns the button into a quantity stepper; taking the last one out turns it back. */}
      <AddToCart quantity={quantity} onQuantityChange={setQuantity} max={6} quantityLabel="Kits in basket" />
    </div>
  );
}
