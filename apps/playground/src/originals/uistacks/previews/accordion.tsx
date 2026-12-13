/* The same scene as Kiln's accordion demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: Kiln's segmented control (the style picker is two Buttons). */
import { Accordion, type AccordionItem, type AccordionVariant } from "../components/navigation/accordion";
import { Button } from "../components/actions/button";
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

const ACCORDION_LOOKS: { value: AccordionVariant; label: string }[] = [
  { value: "contained", label: "Contained" },
  { value: "separated", label: "Separated" },
];

export default function AccordionDemo() {
  const [open, setOpen] = useState<string[]>(["switch"]);
  const [look, setLook] = useState<AccordionVariant>("contained");
  const allOpen = open.length === BILLING_FAQ.length;
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] font-medium text-fg">Billing questions</p>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Accordion style" className="flex gap-1">
            {ACCORDION_LOOKS.map((o) => (
              <Button key={o.value} size="xs" variant={o.value === look ? "secondary" : "ghost"} aria-pressed={o.value === look} onClick={() => setLook(o.value)}>
                {o.label}
              </Button>
            ))}
          </div>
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
