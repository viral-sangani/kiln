# Resend button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A resend-code button with its own countdown that charges up, then sends and starts over.

```tsx
import { ResendButton } from "@kiln/ui/glass";
```

Search words: resend code, resend email, cooldown button, countdown, verification code, otp resend, rate limit.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ResendButton } from "@kiln/ui/glass";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Resend button ──────────────────────────────────────────────────────────────────────────────
export default function ResendButtonDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Check your email</p>
        <p className="text-caption text-ink-muted">We sent a 6-digit code to maya@example.com.</p>
      </div>
      {/* Starts in its cooldown, as right after the first code went out. */}
      <ResendButton seconds={20} onResend={() => wait(800)} />
    </div>
  );
}
```

## API

### ResendButton

A resend-code button that is its own timer. During the cooldown an accent tint charges across the pill while the
seconds roll down. Fully charged, it turns into the primary button, the arrow spins a full turn and the words roll
to Resend code. Pressing shows a spinner while the code sends, pops a check with Code sent, then charges again.

`ResendButton(props: ResendButtonProps)`. Defaults: `seconds = 30`, `startOnMount = true`, `label = "Resend code"`, `cooldownLabel = "Resend in {time}"`, `sendingLabel = "Sending"`, `sentLabel = "Code sent"`, `waitLabel = "Available in {time}"`, `availableLabel = "You can resend the code now"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface ResendButtonProps extends NativeButton {
  /** Length of the cooldown in seconds, e.g. 60. */
  seconds?: number;
  /** Sends the code again, e.g. `() => api.resendCode(email)`. Return a promise to show Sending until it settles; Code sent shows once it resolves, then the cooldown starts again. If it rejects, the button is ready again. */
  onResend?: () => unknown;
  /** Start in the cooldown, as right after the first code went out. Turn it off when nothing has been sent yet. */
  startOnMount?: boolean;
  /** Called once the cooldown ends and the button can be pressed, e.g. to show a hint. */
  onAvailable?: () => void;
  /** The button's name and its ready words, e.g. "Resend email". */
  label?: string;
  /** The words during the cooldown; {time} becomes the countdown, e.g. "Try again in {time}". */
  cooldownLabel?: string;
  /** The words while it sends, e.g. "Sending email". */
  sendingLabel?: string;
  /** The words once sent, also announced, e.g. "Email sent". */
  sentLabel?: string;
  /** Read with the button during the cooldown; {time} becomes the countdown, e.g. "You can ask again in {time}". */
  waitLabel?: string;
  /** Announced when the cooldown ends, e.g. "You can resend the email now". */
  availableLabel?: string;
  /** 32, 36 or 40 px tall. */
  size?: ResendButtonSize;
}
```

### Types

```ts
export type ResendButtonSize = "sm" | "md" | "lg";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/resend-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/resend-button` in the playground.
