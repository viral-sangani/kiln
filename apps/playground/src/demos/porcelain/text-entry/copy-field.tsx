"use client";

import { CopyField } from "@kiln/ui/porcelain";
import { useId, useState } from "react";

export default function CopyFieldDemo() {
  const linkId = useId();
  const keyId = useId();
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("The invite link stops working after 7 days.");
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={linkId} className="w-fit text-body font-medium text-ink">
          Invite link
        </label>
        <CopyField
          id={linkId}
          label="invite link"
          value="https://app.example.com/join/q3-planning-7fq2"
          display="app.example.com/join/q3-planning"
          onCopy={() => setNote("Invite link copied. Anyone with it can join as a viewer.")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={keyId} className="w-fit text-body font-medium text-ink">
          Secret key
        </label>
        <CopyField
          id={keyId}
          content="secret"
          label="secret key"
          value="lsk_live_4fT9xQ2mB7rW1nZ8a9Xq"
          revealed={revealed}
          onRevealedChange={(next) => {
            setRevealed(next);
            setNote(next ? "Secret key shown. Hide it before you share your screen." : "Secret key hidden.");
          }}
          onCopy={() => setNote("Secret key copied. Keep it on your server, never in the browser.")}
        />
      </div>
      <p role="status" className="text-label text-ink-muted">
        {note}
      </p>
    </div>
  );
}
