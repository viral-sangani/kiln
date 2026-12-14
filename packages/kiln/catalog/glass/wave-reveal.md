# Wave reveal

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Two screens in one box, such as a checkout and its confirmation, where a coloured wave from the pressed button carries in the second.

```tsx
import { WaveReveal } from "@kiln/ui/glass";
```

Search words: screen transition, success animation, ripple transition, page transition, payment confirmation, reveal effect.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/glass";
import { WaveReveal } from "@kiln/ui/glass";
import { Check, CreditCard } from "lucide-react";

// ─── Wave reveal ────────────────────────────────────────────────────────────────────────────────
export default function WaveRevealDemo() {
  const [paid, setPaid] = useState(false);
  return (
    <WaveReveal
      revealed={paid}
      className="w-full rounded-panel bg-panel shadow-resting"
      revealedContent={
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-positive-wash text-positive-ink" aria-hidden>
            <Check size={20} />
          </span>
          <div>
            <p className="text-lead font-medium leading-6 text-ink">Payment received</p>
            <p className="mt-1 text-body leading-5 text-ink-muted">$48.00 to Larkspur Studio. A receipt is on its way.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setPaid(false)}>
            Done
          </Button>
        </div>
      }
    >
      <div className="flex min-h-64 flex-col justify-between gap-4 p-6">
        <div>
          <p className="text-label leading-5 text-ink-muted">Order summary</p>
          <div className="mt-3 flex items-center justify-between text-body leading-5 text-ink">
            <span>Brand workshop, 2 seats</span>
            <span className="tabular-nums">$48.00</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-label leading-5 text-ink-muted">
            <span>Card ending 4242</span>
            <span>Visa</span>
          </div>
        </div>
        <Button leadingIcon={<CreditCard />} onClick={() => setPaid(true)} className="self-stretch">
          Pay $48.00
        </Button>
      </div>
    </WaveReveal>
  );
}
```

## API

### WaveReveal

Two screens in one box, such as a form and its confirmation: flipping `revealed` sends a coloured wave out from the
button that was pressed, carrying the second screen in behind its front and leaving a glow on the edges. Only the
screen on show is in the accessibility tree and the tab order, and focus moves with it; reduced motion cross-fades.

`WaveReveal(props: WaveRevealProps)`. Defaults: `type = "vertical"`, `duration = 1.6`, `palette = "viz"`, `className = ""`.

```ts
export interface WaveRevealProps extends NativeDiv {
  /** The first screen, shown while `revealed` is false, e.g. a checkout summary with a Pay button. */
  children: ReactNode;
  /** The screen the wave carries in when `revealed` turns true, e.g. the payment confirmation. */
  revealedContent: ReactNode;
  /** Which screen shows. Flip it to play the wave; flipping it back plays the wave again toward the first screen. */
  revealed: boolean;
  /** The wave's shape: a wide arc travelling up ("vertical"), a tall arc travelling sideways ("horizontal"), or a ring from the centre. */
  type?: WaveRevealType;
  /** Where the wave leaves from, e.g. the confirm button's ref. Without it, it leaves from the last press inside, else
   *  from the bottom edge, the left edge or the centre. */
  sourceRef?: RefObject<HTMLElement | null>;
  /** Seconds the wave takes to cross, e.g. 1.2. A short gather before it and the fading edge glow after add about 1.3 s. */
  duration?: number;
  /** Which tokens colour the wave: the chart hues ("viz"), the accent family ("signal") or the AI accent ("ai"). */
  palette?: WaveRevealPalette;
  /** Called when a wave has finished, with the `revealed` value it carried in, e.g. to move focus or log the step. */
  onRevealComplete?: (revealed: boolean) => void;
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type WaveRevealType = "vertical" | "horizontal" | "center";

export type WaveRevealPalette = "viz" | "signal" | "ai";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/wave-reveal.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/wave-reveal` in the playground.
