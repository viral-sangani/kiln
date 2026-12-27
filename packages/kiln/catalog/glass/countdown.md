# Countdown

Liquid Glass theme · Marketing · component · ported from Arc (MIT)

A countdown to a date with rolling digits, in large type, as a compact pill, or inline in a sentence, that says when it reaches zero.

```tsx
import { Countdown, countdownToEpoch, countdownParts, countdownSpoken, countdownLabels } from "@kiln/ui/glass";
```

Search words: countdown timer, launch timer, time remaining, sale ends, clock, deadline, flip clock.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Countdown } from "@kiln/ui/glass";
import { useEffect, useState } from "react";

/* Countdown: when Saturday's orders close, a compact pill for the next tray, and one inside a sentence. */
const MINUTE = 60_000;

export default function CountdownDemo() {
  // The targets are set once the page is in the browser, so the server and the first render agree; until then the
  // countdowns hold their place.
  const [orders, setOrders] = useState<number>(NaN);
  const [tray, setTray] = useState<number>(NaN);
  const [buns, setBuns] = useState<number>(NaN);
  useEffect(() => {
    const now = Date.now();
    setOrders(now + ((1 * 24 + 7) * 60 + 18) * MINUTE);
    setTray(now + 14 * MINUTE + 30_000);
    setBuns(now + 12_000);
  }, []);
  return (
    <div className="grid w-full justify-items-center gap-5">
      <Countdown target={orders} units={["days", "hours", "minutes"]} label="Saturday orders close in" />
      <Countdown target={tray} variant="compact" units={["minutes", "seconds"]} label="Next tray out of the oven in" completeLabel="Out of the oven" />
      <p className="m-0 text-center text-body text-ink-muted">
        The cinnamon knots come out in <Countdown target={buns} variant="inline" units={["minutes", "seconds"]} completeLabel="a moment ago" label="Cinnamon knots out in" />.{" "}
        <button type="button" className="rounded-micro text-ink underline decoration-ink-faint underline-offset-[3px] outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-signal" onClick={() => setBuns(Date.now() + 12_000)}>
          Bake another tray
        </button>
      </p>
    </div>
  );
}
```

## API

### Countdown

`Countdown(props: CountdownProps)`. Defaults: `units = DEFAULT_UNITS`, `variant = "large"`, `clock = systemClock`, `locale = "en-US"`, `className = ""`.

```ts
export interface CountdownProps extends Omit<ComponentProps<"span">, "children" | "role"> {
  /**
   * The moment to count down to, e.g. "2026-10-06T10:00:00-07:00". A number is epoch milliseconds and a Date is used
   * as is. A string without an offset, e.g. "2026-10-06T10:00", is wall time in `timeZone`, or UTC without one, so the
   * result never depends on the visitor's own time zone.
   */
  target: Date | number | string;
  /** IANA zone for a target string without an offset, e.g. "America/Los_Angeles". Daylight saving is resolved for the target date. */
  timeZone?: string;
  /** Units to show, e.g. ["hours", "minutes", "seconds"]. The largest absorbs the rest, so hours pass 24 when days are left out. */
  units?: CountdownUnit[];
  /** Big digits for a launch page, a pill for a card or a table cell, or plain inline text for a sentence or a bar. */
  variant?: CountdownVariant;
  /** Shown once the target passes; the digits give way to it, e.g. "Live now". */
  completeLabel?: ReactNode;
  /** Fires once, the moment the countdown reaches zero while mounted, e.g. to swap in the live stream. */
  onComplete?: () => void;
  /** The timer's accessible name, e.g. "Keynote starts in". */
  label?: string;
  /** Clock in epoch milliseconds, e.g. a server-synced one when the visitor's device time can't be trusted. */
  clock?: () => number;
  /** Writes the digits, e.g. "ar-EG" for Arabic-Indic digits (default "en-US"). */
  locale?: string;
  /** Replace any built-in word, e.g. for another language: `{ days: "Tage", dayOther: "{count} Tage" }`. */
  labels?: Partial<CountdownLabels>;
}
```

### Also exported

```ts
/**
 * A countdown target as epoch milliseconds, without ever reading the device's time zone: a number or Date as is, an
 * ISO string with Z or an offset exactly, and a wall time without one in `timeZone` (UTC when there is none).
 */
function countdownToEpoch(target: Date | number | string, timeZone?: string): number

/** Whole seconds split across the units shown, largest first; the largest absorbs the rest. */
function countdownParts(seconds: number, units: readonly CountdownUnit[] = DEFAULT_UNITS): CountdownPart[]

/**
 * The time left as words, e.g. "2 days, 4 hours, 12 minutes"; seconds are spoken only in the last minute. Pass `words`
 * and `locale` for another language.
 */
function countdownSpoken(parts: readonly CountdownPart[], seconds: number, words: CountdownLabels = countdownLabels, locale = "en-US"): string

/** Every word the countdown shows or reads out. `{count}` is filled in. */
const countdownLabels // 19 keys
```

### Types

```ts
export type CountdownUnit = "days" | "hours" | "minutes" | "seconds";

/** large: big digits with unit names under them; compact: one line in a pill; inline: one line of text that takes the
 *  surrounding font, for a sentence or a bar. */
export type CountdownVariant = "large" | "compact" | "inline";

export interface CountdownPart {
  unit: CountdownUnit;
  value: number;
}

export type CountdownLabels = typeof countdownLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/countdown. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/countdown.tsx`.
