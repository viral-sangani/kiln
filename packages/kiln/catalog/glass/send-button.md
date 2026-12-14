# Send button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A send button whose paper plane flies off while the message sends, then lands a check with Sent.

```tsx
import { SendButton } from "@kiln/ui/glass";
```

Search words: submit button, send message, paper plane, async button, loading button, chat send.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SendButton, Textarea } from "@kiln/ui/glass";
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
  size?: SendButtonSize;
}
```

### Types

```ts
export type SendButtonSize = "sm" | "md" | "lg";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/send-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/send-button` in the playground.
