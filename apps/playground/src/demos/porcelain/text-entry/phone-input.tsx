"use client";

import { Button, PhoneInput } from "@kilnui/react/porcelain";
import { useState } from "react";

export default function PhoneInputDemo() {
  const [phone, setPhone] = useState("+353871234567");
  const [valid, setValid] = useState(true);
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-3">
      <PhoneInput
        label="Mobile number"
        name="phone"
        value={phone}
        onValueChange={(v, details) => {
          setPhone(v);
          setValid(details.valid);
          setSentTo(null);
        }}
        hint="We text you when your bike is ready to collect."
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="min-w-0 text-label text-ink-muted">
          {sentTo ? `Test text sent to ${sentTo}` : valid ? `Saved as ${phone}` : "Enter the full number."}
        </p>
        <Button size="sm" variant="secondary" disabled={!valid} onClick={() => setSentTo(phone)}>
          Send test text
        </Button>
      </div>
    </div>
  );
}
