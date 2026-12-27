# Send button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A send button whose paper plane flies off while the message sends, then lands a check with Sent.

```tsx
import { SendButton } from "@kilnui/react/glass";
```

Search words: submit button, send message, paper plane, async button, loading button, chat send.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SendButton, Textarea } from "@kilnui/react/glass";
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
```

## API

### SendButton

A send you can watch go. The paper plane winds up and takes off through the top right of the pill, drawing a
contrail that erases from its tail; three dots bounce while it sends; a check pops in for Sent; then the plane flies
back in from the bottom left, as if it had looped around. With reduced motion the faces simply swap.

`SendButton(props: SendButtonProps)`. Defaults: `label = "Send"`, `sendingLabel = "Sending"`, `sentLabel = "Sent"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface SendButtonProps extends NativeButton {
  /** Sends. Return a promise to keep Sending up until it settles, e.g. `() => api.sendInvite(email)`. If it rejects, the button is ready again at once. */
  onSend?: () => unknown;
  /** The word before sending, e.g. "Send invite". */
  label?: string;
  /** The word while it sends, e.g. "Sending invite". */
  sendingLabel?: string;
  /** The word once sent, also announced, e.g. "Invite sent". */
  sentLabel?: string;
  /** 32, 36 or 40 px tall. */
  /** The phase, when the parent controls it: "busy" while its own request runs, "done" when it worked, "idle" again
   *  when it failed. Without it the button runs its own round from `onSend`. */
  status?: SendButtonStatus;
  /** Called with each phase the button moves to. */
  onStatusChange?: (status: SendButtonStatus) => void;
  size?: SendButtonSize;
}
```

### Types

```ts
export type SendButtonSize = "sm" | "md" | "lg";

/** Ready, working, or showing that it worked. */
export type SendButtonStatus = MicroActionsTaskPhase;
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/send-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/send-button.tsx`.
