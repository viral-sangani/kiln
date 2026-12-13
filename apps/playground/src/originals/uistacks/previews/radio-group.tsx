/* The same scene as Kiln's radio-group demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the tiles layout (cards instead). */
import { RadioGroup, type RadioOption } from "../components/choice/radio-group";
import { Gift, Leaf, Package } from "lucide-react";
import { useState } from "react";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/* Radio group: packaging tiles with an icon each (the ring glides between them) and shipping cards with a price
   each; the order total follows both picks. */
const ITEMS_TOTAL = 186;

const PACKAGING: (RadioOption & { cost: number })[] = [
  { value: "box", label: "Recycled box", description: "Paper filler, no plastic", icon: <Package />, cost: 0 },
  { value: "gift", label: "Gift wrap", description: "With a handwritten card", icon: <Gift />, cost: 6 },
  { value: "mailer", label: "Eco mailer", description: "Compostable pouch", disabledReason: "Too small for this order", icon: <Leaf />, cost: 2, disabled: true },
].map((o) => ({ ...o, meta: o.cost === 0 ? "Free" : usd.format(o.cost) }));

const SHIPPING: (RadioOption & { cost: number })[] = [
  { value: "standard", label: "Standard", description: "4 to 6 business days", cost: 0 },
  { value: "express", label: "Express", description: "2 business days", cost: 12 },
  { value: "overnight", label: "Overnight", description: "Next business day if you order by 2 PM", cost: 28 },
  { value: "courier", label: "Same day courier", description: "Not available for this address", cost: 45, disabled: true },
].map((o) => ({ ...o, meta: o.cost === 0 ? "Free" : usd.format(o.cost) }));

export default function RadioGroupDemo() {
  const [method, setMethod] = useState("express");
  const [wrap, setWrap] = useState("box");
  const shipping = SHIPPING.find((o) => o.value === method)?.cost ?? 0;
  const packaging = PACKAGING.find((o) => o.value === wrap)?.cost ?? 0;
  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <RadioGroup label="Packaging" layout="cards" options={PACKAGING} value={wrap} onValueChange={setWrap} />
      <RadioGroup
        label="Shipping method"
        description="Every option comes with tracking."
        layout="cards"
        options={SHIPPING}
        value={method}
        onValueChange={setMethod}
      />
      <p className="flex items-center justify-between border-t border-border pt-3 text-[14px]">
        <span className="text-fg-muted">Order total</span>
        <span className="font-medium tabular-nums text-fg">{usd.format(ITEMS_TOTAL + packaging + shipping)}</span>
      </p>
    </div>
  );
}
