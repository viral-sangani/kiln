"use client";

import { SendButton, Textarea } from "@kiln/ui/porcelain";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Send button ────────────────────────────────────────────────────────────────────────────────
export default function SendButtonDemo() {
  const [message, setMessage] = useState("Thanks, the new invoice layout looks great. Shipping it Friday.");
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Textarea label="Reply to Juniper Labs" value={message} onValueChange={setMessage} minRows={2} />
      {/* Return a promise from onSend to show the flight until it settles. */}
      <SendButton
        className="self-end"
        disabled={message.trim() === ""}
        onSend={async () => {
          await wait(900);
          setMessage("");
        }}
      />
    </div>
  );
}
