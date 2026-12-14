# Accordion

Liquid Glass theme · Navigation · component · ported from UI Stacks (MIT)

Stacked headers that open to show their content, one at a time or several together.

```tsx
import { Accordion } from "@kiln/ui/glass";
```

Search words: accordion, collapsible, FAQ, disclosure, expand collapse, details, bouncy accordion, split accordion.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import {
  Accordion,
  Button,
  SegmentedControl,
  type AccordionItem,
  type AccordionVariant,
  type SegmentedControlOption,
} from "@kiln/ui/glass";
import { useState } from "react";

/* Accordion: a billing FAQ where several answers can stay open, with expand and collapse all, as one contained card
   or split, where an open answer springs out into a card of its own. */
const BILLING_FAQ: AccordionItem[] = [
  {
    value: "switch",
    title: "Can I switch plans later?",
    content: "Yes. Upgrades apply right away and we prorate the difference. Downgrades start with your next billing cycle.",
  },
  {
    value: "seats",
    title: "How are new seats billed?",
    content: "A seat added partway through a cycle is charged for the days that are left, then joins your regular invoice.",
  },
  {
    value: "trial",
    title: "What happens when my trial ends?",
    content: "Your workspace turns read-only for 30 days, so you have time to pick a plan or export everything.",
  },
  {
    value: "nonprofit",
    title: "Do you offer nonprofit pricing?",
    content: "Registered nonprofits get 40% off any yearly plan. Send your registration number to the billing team.",
  },
];

const ACCORDION_LOOKS: SegmentedControlOption[] = [
  { value: "contained", label: "Contained" },
  { value: "split", label: "Split" },
];

export default function AccordionDemo() {
  const [open, setOpen] = useState<string[]>(["switch"]);
  const [look, setLook] = useState<AccordionVariant>("contained");
  const allOpen = open.length === BILLING_FAQ.length;
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body font-medium text-ink">Billing questions</p>
        <div className="flex items-center gap-2">
          <SegmentedControl aria-label="Accordion style" size="sm" options={ACCORDION_LOOKS} value={look} onValueChange={(v) => setLook(v as AccordionVariant)} />
          <Button size="xs" variant="ghost" onClick={() => setOpen(allOpen ? [] : BILLING_FAQ.map((q) => q.value))}>
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </div>
      </div>
      {/* Level 4: the questions sit under the tile's own heading. */}
      <Accordion items={BILLING_FAQ} type="multiple" variant={look} value={open} onValueChange={setOpen} headingLevel={4} />
    </div>
  );
}
```

## API

### Accordion

`Accordion(props: AccordionProps)`. Defaults: `variant = "plain"`, `size = "md"`, `type = "single"`, `defaultValue = []`, `headingLevel = 3`, `className = ""`.

```ts
export interface AccordionProps {
  items: AccordionItem[];
  /** Plain divider rows, rows inside one card, one card per item, or "split": rows joined in one card, where an open
   *  item springs out into a card of its own. */
  variant?: AccordionVariant;
  size?: "sm" | "md";
  /** "single" keeps one item open at a time; "multiple" lets several stay open. */
  type?: "single" | "multiple";
  /** The open items, by value. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Heading level that wraps each header button, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}
```

### Types

```ts
export type AccordionVariant = "plain" | "contained" | "separated" | "split";

export interface AccordionItem {
  value: string;
  title: string;
  content: ReactNode;
  /** A glyph before the title. */
  icon?: ReactNode;
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/accordion.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/navigation/accordion` in the playground.
