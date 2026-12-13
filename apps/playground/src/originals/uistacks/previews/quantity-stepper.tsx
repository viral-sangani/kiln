/* The same scene as Kiln's quantity-stepper demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { QuantityStepper } from "../components/choice/quantity-stepper";
import { Undo2 } from "lucide-react";
import { useState } from "react";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/* Quantity stepper: cart lines whose minus turns into remove at a quantity of one. */
const CART = [
  { id: "throw", name: "Linen throw", detail: "Oat, 130 × 170 cm", price: 68 },
  { id: "mugs", name: "Stoneware mugs, set of 2", detail: "Speckled sand", price: 34 },
  { id: "candle", name: "Beeswax candle", detail: "Unscented, 40 hour burn", price: 18 },
];

export default function QuantityStepperDemo() {
  const [qty, setQty] = useState<Record<string, number>>({ throw: 1, mugs: 2, candle: 3 });
  const lines = CART.filter((item) => qty[item.id] > 0);
  const removed = CART.length - lines.length;
  const subtotal = lines.reduce((sum, item) => sum + item.price * qty[item.id], 0);
  return (
    <div className="flex w-full max-w-sm flex-col">
      {lines.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border">
          {lines.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-fg">{item.name}</p>
                <p className="truncate text-[13px] text-fg-muted">{item.detail}</p>
              </div>
              <QuantityStepper
                size="sm"
                min={1}
                max={10}
                value={qty[item.id]}
                onValueChange={(n) => setQty((q) => ({ ...q, [item.id]: n }))}
                onRemove={() => setQty((q) => ({ ...q, [item.id]: 0 }))}
                aria-label={`Quantity, ${item.name}`}
              />
              <p className="w-16 shrink-0 text-right text-[14px] tabular-nums text-fg">{usd.format(item.price * qty[item.id])}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-[14px] text-fg-muted">Your cart is empty.</p>
      )}
      <div className="flex min-h-11 items-center justify-between gap-3 border-t border-border pt-3">
        {removed > 0 ? (
          <Button
            size="xs"
            variant="ghost"
            leadingIcon={<Undo2 />}
            onClick={() => setQty((q) => Object.fromEntries(CART.map((item) => [item.id, q[item.id] || 1])))}
          >
            Put back {removed} {removed === 1 ? "item" : "items"}
          </Button>
        ) : (
          <span className="text-[13px] text-fg-muted">Ships in 2 to 3 days</span>
        )}
        <p className="text-[14px] text-fg-muted">
          Subtotal <span className="font-medium tabular-nums text-fg">{usd.format(subtotal)}</span>
        </p>
      </div>
    </div>
  );
}
