"use client";

import { Button, Dialog, Input, RadioGroup } from "@kilnui/react/porcelain";
import { Check, Printer } from "lucide-react";
import { useRef, useState } from "react";

/* Dialog: ordering a print of a photograph from the archive, in three views inside one panel. The title and footer
   follow the view, the panel springs to each view's height, and focus moves to the new view's first control. */
const SIZES = [
  { value: "a4", label: "A4, 21 × 30 cm", description: "Archival paper, unframed. £28." },
  { value: "a3", label: "A3, 30 × 42 cm", description: "Archival paper, unframed. £45." },
  { value: "a2", label: "A2, 42 × 59 cm", description: "Printed to order from the full-size scan. £80." },
];

export default function DialogDemo() {
  const [size, setSize] = useState("a3");
  const [email, setEmail] = useState("");
  const [ordered, setOrdered] = useState("");
  const emailField = useRef<HTMLInputElement>(null);
  const chosen = SIZES.find((s) => s.value === size)!;
  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog
        trigger={
          <Button variant="secondary" leadingIcon={<Printer />}>
            Order a print
          </Button>
        }
        defaultView="size"
        title={({ view }) => (view === "size" ? "Order a print" : view === "confirm" ? "Check your order" : "Order placed")}
        description="Harbour at dawn, plate 1912-041"
        size="sm"
        initialFocus={emailField}
        footer={({ view, setView, close }) =>
          view === "size" ? (
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button disabled={!email.includes("@")} onClick={() => setView("confirm")}>
                Continue
              </Button>
            </>
          ) : view === "confirm" ? (
            <>
              <Button variant="secondary" onClick={() => setView("size")}>
                Back
              </Button>
              <Button
                onClick={() => {
                  setOrdered(`${chosen.label.split(",")[0]} print ordered. A receipt went to ${email}.`);
                  setView("done");
                }}
              >
                Place order
              </Button>
            </>
          ) : (
            <Button onClick={close}>Done</Button>
          )
        }
      >
        {({ view }) =>
          view === "size" ? (
            <div className="flex flex-col gap-5">
              <RadioGroup label="Size" options={SIZES} value={size} onValueChange={setSize} />
              <Input ref={emailField} type="email" label="Email for the receipt" placeholder="you@example.com" value={email} onValueChange={setEmail} />
            </div>
          ) : view === "confirm" ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-control bg-inset p-4 text-body">
              <dt className="text-ink-muted">Print</dt>
              <dd className="text-ink">{chosen.label}</dd>
              <dt className="text-ink-muted">Paper</dt>
              <dd className="text-ink">Hahnemühle Photo Rag, 308 gsm</dd>
              <dt className="text-ink-muted">Receipt</dt>
              <dd className="truncate text-ink">{email}</dd>
            </dl>
          ) : (
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-positive-wash text-positive-ink">
                <Check aria-hidden size={18} />
              </span>
              <p className="text-body text-ink-muted">Prints leave the studio in about ten working days. We&apos;ll email you when yours is on its way.</p>
            </div>
          )
        }
      </Dialog>
      <p aria-live="polite" className="text-center text-label text-ink-muted">
        {ordered || "No prints ordered yet."}
      </p>
    </div>
  );
}
