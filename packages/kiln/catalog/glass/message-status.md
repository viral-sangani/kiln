# Message status

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

The ticks under a chat message that go from sending to sent, delivered and read, with an optional word.

```tsx
import { MessageStatus, MESSAGE_STATUS_LABELS } from "@kiln/ui/glass";
```

Search words: read receipt, delivery status, double tick, seen, message ticks, whatsapp ticks, chat.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, MessageStatus, type MessageStatusValue } from "@kiln/ui/glass";
import { useEffect, useState } from "react";

// ─── Message status ─────────────────────────────────────────────────────────────────────────────
const STEPS: MessageStatusValue[] = ["sending", "sent", "delivered", "read"];

export default function MessageStatusDemo() {
  const [step, setStep] = useState(0);
  // The message moves along on its own, as it would with a real chat backend.
  useEffect(() => {
    if (step >= STEPS.length - 1) return;
    const id = setTimeout(() => setStep((current) => current + 1), 1200);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex flex-col items-end gap-1">
        <p className="max-w-[85%] rounded-panel bg-inset px-3.5 py-2 text-body leading-5 text-ink">Running ten minutes late, save me a seat by the window?</p>
        <div className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          <span>9:41</span>
          <MessageStatus status={STEPS[step]!} showLabel />
        </div>
      </div>
      <Button size="sm" variant="ghost" className="self-start" onClick={() => setStep(0)}>
        Send again
      </Button>
    </div>
  );
}
```

## API

### MessageStatus

The delivery state of a sent message as round badges: a ring fills while it sends, then closes into a filled badge
with a check for Sent; a second badge slides out from behind it for Delivered; and both take the accent, one after the
other, when it is read. Set `--message-status-halo` to the bubble's colour when it sits on one.

`MessageStatus(props: MessageStatusProps)`. Defaults: `showLabel = false`, `className = ""`.

```ts
export interface MessageStatusProps extends Omit<ComponentProps<"span">, "children"> {
  /** The delivery stage, e.g. "delivered". Moving forward animates the badges to the next stage. */
  status: MessageStatusValue;
  /** Shows the stage as a word after the badges, e.g. "Delivered". Without it the badges are an image named for it. */
  showLabel?: boolean;
  /** Other words for the stages, e.g. `{ read: "Seen" }`. */
  labels?: Partial<Record<MessageStatusValue, string>>;
}
```

### Also exported

```ts
const MESSAGE_STATUS_LABELS: Record<MessageStatusValue, string> = { sending: "Sending", sent: "Sent", delivered: "Delivered", read: "Read" }
```

### Types

```ts
export type MessageStatusValue = "sending" | "sent" | "delivered" | "read";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/message-status.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-chat/message-status` in the playground.
