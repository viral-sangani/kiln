"use client";

import { Button, Stepper, type StepperStep } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Stepper: a four-step checkout, with Back and Next; finished steps can be revisited. */
const CHECKOUT: StepperStep[] = [
  { id: "basket", label: "Basket", description: "3 items" },
  { id: "delivery", label: "Delivery", description: "Address and timing" },
  { id: "payment", label: "Payment", description: "Card or invoice" },
  { id: "review", label: "Review", description: "Check and place order" },
];

export default function StepperDemo() {
  const [step, setStep] = useState(1);
  return (
    <div className="grid w-full gap-6">
      <Stepper steps={CHECKOUT} value={step} onValueChange={setStep} navigable label="Checkout" />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        <Button disabled={step === CHECKOUT.length} onClick={() => setStep(step + 1)}>
          {step >= CHECKOUT.length - 1 ? "Place order" : "Next"}
        </Button>
      </div>
    </div>
  );
}
