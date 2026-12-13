/* The same scene as Kiln's phone-input demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { PhoneInput } from "../components/text-entry/phone-input";
import { useState } from "react";

export default function PhoneInputDemo() {
  const [phone, setPhone] = useState("+14155550132");
  const [valid, setValid] = useState(true);
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-3">
      <PhoneInput
        label="Mobile number"
        value={phone}
        onValueChange={(v, details) => {
          setPhone(v);
          setValid(details.valid);
          setSentTo(null);
        }}
        hint="We’ll text you when a payout lands."
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="min-w-0 text-[13px] text-fg-muted">
          {sentTo ? `Test text sent to ${sentTo}` : valid ? `Saved as ${phone}` : "Enter the full number."}
        </p>
        <Button size="sm" variant="secondary" disabled={!valid} onClick={() => setSentTo(phone)}>
          Send test text
        </Button>
      </div>
    </div>
  );
}
