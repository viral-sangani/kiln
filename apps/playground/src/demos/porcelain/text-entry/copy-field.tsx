"use client";

import { CopyField } from "@kilnui/react/porcelain";
import { useId, useState } from "react";

export default function CopyFieldDemo() {
  const linkId = useId();
  const keyId = useId();
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("Send the customer this link to follow their repair.");
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={linkId} className="w-fit text-body font-medium text-ink">
          Repair tracking link
        </label>
        <CopyField
          id={linkId}
          label="repair tracking link"
          value="https://spokeandchain.example/track/R-4821-k7fq2"
          display="spokeandchain.example/track/R-4821"
          onCopy={() => setNote("Link copied. Ines can follow repair R-4821 without signing in.")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={keyId} className="w-fit text-body font-medium text-ink">
          Parts supplier API key
        </label>
        <CopyField
          id={keyId}
          content="secret"
          label="supplier API key"
          value="sup_live_4fT9xQ2mB7rW1nZ8a9Xq"
          revealed={revealed}
          onRevealedChange={(next) => {
            setRevealed(next);
            setNote(next ? "Key shown. Hide it before a customer looks at the screen." : "Key hidden.");
          }}
          onCopy={() => setNote("Key copied. Paste it into the stock sync settings only.")}
        />
      </div>
      <p role="status" className="text-label text-ink-muted">
        {note}
      </p>
    </div>
  );
}
