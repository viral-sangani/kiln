# Add to cart

Liquid Glass theme · Actions · component · ported from beUI (MIT)

An add-to-cart button that morphs into a quantity stepper once the item is in the cart.

```tsx
import { AddToCart } from "@kiln/ui/glass";
```

Search words: buy button, shopping cart, add to bag, quantity stepper, basket, ecommerce.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AddToCart } from "@kiln/ui/glass";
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
```

## API

### AddToCart

An add to cart button that turns into a quantity stepper: the pill resizes, the label folds away and the stepper opens
out of the spot it left, around the count. Removing the last item folds it back into the button.

`AddToCart(props: AddToCartProps)`. Defaults: `defaultQuantity = 0`, `max = 99`, `disabled = false`, `label = "Add to cart"`, `quantityLabel = "Quantity"`, `size = "md"`, `morphWidth = true`, `className = ""`.

```ts
export interface AddToCartProps extends NativeDiv {
  /** Items of this product in the cart, for controlled use; 0 shows the add button, e.g. `quantity={line?.quantity ?? 0}`. */
  quantity?: number;
  /** The quantity it starts with when uncontrolled. */
  defaultQuantity?: number;
  /** Called with the new quantity when an item is added or removed, e.g. `(n) => cart.set(product.id, n)`. */
  onQuantityChange?: (quantity: number) => void;
  /** Most items one cart line can hold, e.g. 10. */
  max?: number;
  /** Blocks adding and stepping, and dims the control. */
  disabled?: boolean;
  /** The add button's words, e.g. "Add to bag". */
  label?: string;
  /** Names the stepper for screen readers; its Remove button reads the part after the comma, e.g. "Quantity, Linen throw". */
  quantityLabel?: string;
  /** sm is 32 px tall, md 40 px, as Quantity stepper's sizes. */
  size?: AddToCartSize;
  /** Resize to fit each face (default). Turn it off and give it a width, e.g. `className="w-full"`, to keep one size. */
  morphWidth?: boolean;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type AddToCartSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/add-to-cart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/add-to-cart` in the playground.
