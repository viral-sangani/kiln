"use client";

import { SendButton, Textarea } from "@kilnui/react/porcelain";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function SendButtonDemo() {
  const [message, setMessage] = useState("Made this with sweet potato instead of squash. Roast it 10 minutes longer and it’s perfect.");
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Textarea label="Leave a note for Ines" value={message} onValueChange={setMessage} minRows={2} />
      {/* Return a promise from onSend to show the flight until it settles; reject it and the button is ready again. */}
      <div className="flex justify-end">
        <SendButton
          label="Post note"
          sendingLabel="Posting"
          sentLabel="Posted"
          disabled={message.trim() === ""}
          onSend={async () => {
            await wait(900);
            setMessage("");
          }}
        />
      </div>
    </div>
  );
}
