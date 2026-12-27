# Radio group

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

Exactly one pick from a short list, as plain radios, as cards with a price, or as icon tiles with a gliding ring.

```tsx
import { RadioGroup } from "@kilnui/react/glass";
```

Search words: radio buttons, single choice, option cards, plan picker, shipping options, radio cards, radio grid, theme picker, radio tiles, selectable cards.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { RadioGroup, type RadioOption } from "@kilnui/react/glass";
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
      <RadioGroup label="Packaging" layout="tiles" options={PACKAGING} value={wrap} onValueChange={setWrap} />
      <RadioGroup
        label="Shipping method"
        description="Every option comes with tracking."
        layout="cards"
        options={SHIPPING}
        value={method}
        onValueChange={setMethod}
      />
      <p className="flex items-center justify-between border-t border-line pt-3 text-body">
        <span className="text-ink-muted">Order total</span>
        <span className="font-medium tabular-nums text-ink">{usd.format(ITEMS_TOTAL + packaging + shipping)}</span>
      </p>
    </div>
  );
}
```

## API

### RadioGroup

`RadioGroup(props: RadioGroupProps)`. Defaults: `validation = "none"`, `size = "md"`, `layout = "list"`, `orientation = "vertical"`, `hideLabel = false`, `disabled = false`, `className = ""`.

```ts
export interface RadioGroupProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The choices, in order. */
  options: RadioOption[];
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled; a form reset goes back to it. */
  defaultValue?: string;
  /** Called with the chosen option's value. */
  onValueChange?: (value: string) => void;
  /** The question above the options. */
  label?: ReactNode;
  description?: ReactNode;
  /** Error message under the options. Setting it turns the radios red. */
  error?: ReactNode;
  /** Mark the group without a message. `error` wins over this. */
  validation?: "none" | "error";
  size?: "md" | "sm";
  /** List: a radio with its text. Cards: one bordered card per option. Tiles: cards in a grid, the radio in the corner
   *  and the meta (a price) under the text, lined up across a row; for plans and shipping speeds. */
  layout?: "list" | "cards" | "tiles";
  /** One selection ring springs from card to card as the choice moves. On by default for tiles; cards and tiles only. */
  glide?: boolean;
  orientation?: "vertical" | "horizontal";
  /** Up to this many columns, in a grid that wraps, e.g. 3 for theme previews. A narrow container gets fewer, so a
   *  column is never narrower than 9rem (cards) or 7rem (list). */
  columns?: number;
  /** Keep the label and description for screen readers only, when the context already says what the choice is. */
  hideLabel?: boolean;
  /** Posts the chosen value under this name. */
  name?: string;
  /** The id of the form to post with, when the group sits outside it. */
  form?: string;
  /** Stops the form from being sent until something is chosen. */
  required?: boolean;
  /** Turns every option off; a disabled group posts nothing. */
  disabled?: boolean;
  /** Class for the root, which holds the label, the options and the message. */
  className?: string;
}
```

### Types

```ts
export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Right side of a card, e.g. a price. Under the text in a tile, in larger type. */
  meta?: ReactNode;
  /** A 16 px glyph before the label in cards and tiles, e.g. `<Truck />`. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Shown in place of the description while the option is disabled, e.g. "Not available for PO boxes". */
  disabledReason?: ReactNode;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/radio-group. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/radio-group.tsx`.
