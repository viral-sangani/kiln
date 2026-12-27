# Action swap

Liquid Glass theme · Actions · component · ported from Arc (MIT)

Steps through states you name, like Follow then Following, each press moving to the next, with a morph, blur, roll or cascade.

```tsx
import { ActionSwapText, ActionSwap } from "@kilnui/react/glass";
```

Search words: toggle button, follow button, label morph, text swap, stateful button, subscribe button, copy button, animated label.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ActionSwap, type ActionSwapState } from "@kilnui/react/glass";
import { CalendarCheck, CalendarPlus, Check, Link, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const FOLLOW: ActionSwapState[] = [
  { id: "follow", label: "Follow", icon: <UserPlus /> },
  { id: "following", label: "Following", icon: <UserCheck />, tone: "accent" },
];

const PLAN: ActionSwapState[] = [
  { id: "plan", label: "Add to week", icon: <CalendarPlus /> },
  { id: "planned", label: "On Thursday", icon: <CalendarCheck />, tone: "success", pendingLabel: "Adding" },
];

const COPY: ActionSwapState[] = [
  { id: "copy", label: "Copy link", icon: <Link /> },
  { id: "copied", label: "Copied", icon: <Check />, tone: "success", holdFor: 1400 },
];

export default function ActionSwapDemo() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-body font-medium text-ink">Kemi Adeyemi</p>
          <p className="text-caption text-ink-muted">{following ? "Her new recipes will show in your feed" : "West African home cooking · 84 recipes"}</p>
        </div>
        <ActionSwap size="sm" variant="secondary" states={FOLLOW} value={following ? "following" : "follow"} onValueChange={(id) => setFollowing(id === "following")} />
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <ActionSwap size="sm" states={PLAN} effect="roll" onAction={() => wait(800)} />
        <ActionSwap size="sm" variant="secondary" states={COPY} effect="blur" />
      </div>
    </div>
  );
}
```

## API

### ActionSwapText

A label that animates from one text to the next, keeping its width honest: it springs to each new text, or holds
the widest of `reserve`. The visible letters are decoration; screen readers get the current text once. Use it
inside any control whose label changes, e.g. Copy to Copied.

`ActionSwapText(props: ActionSwapTextProps)`. Defaults: `effect = "morph"`, `align = "start"`, `className = ""`.

```ts
export interface ActionSwapTextProps extends Omit<ComponentProps<"span">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The text to show; a new value plays the swap, e.g. "Saved". Screen readers read the current text. */
  text: string;
  /** How the old text leaves and the new one arrives. */
  effect?: ActionSwapEffect;
  /** Every other text this slot shows, e.g. ["Copied"]. The slot keeps the widest one's width and swaps in place;
   *  without it the width springs to each new text. */
  reserve?: readonly string[];
  /** Where the text sits when the slot is wider than it (with `reserve`). */
  align?: "start" | "center";
}
```

### ActionSwap

A compact button that steps through a few related states (Follow and Following, Send, Sending and Sent), morphing
its width, tone, icon and letters together. A press can run an async action first: the pill shows a pending label,
or folds into a round spinner, and shows the failure label if it fails. Each state can move on by itself after a
moment. Every change can be interrupted mid-flight.

`ActionSwap(props: ActionSwapProps)`. Defaults: `failureLabel = "Try again"`, `workingLabel = "Working"`, `effect = "morph"`, `variant = "primary"`, `size = "md"`, `iconOnly = false`, `type = "button"`, `className = ""`.

```ts
export interface ActionSwapProps extends NativeButton {
  /** The states the button steps through on each press, wrapping at the end, e.g. Follow then Following. */
  states: ActionSwapState[];
  /** The id of the state shown, for controlled use, e.g. following ? "following" : "follow". */
  value?: string;
  /** The state shown first when uncontrolled. Defaults to the first. */
  defaultValue?: string;
  /** Called with the next state's id, and the state, once a press has moved on, e.g. (id) => setFollowing(id === "following"). */
  onValueChange?: (value: string, state: ActionSwapState) => void;
  /** Runs on press before the button moves on, e.g. (next) => api.follow(next.id === "following"). Return a promise
   *  to show the working state; a rejection shows `failureLabel`, then returns to where it was. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | PromiseLike<unknown>;
  /** Shown for a moment after `onAction` fails. */
  failureLabel?: string;
  /** Spoken while `onAction` runs into a state with no `pendingLabel`. Default "Working". */
  workingLabel?: string;
  /** How the label changes. */
  effect?: ActionSwapEffect;
  /** Primary fills with the contrast colour; Secondary is a raised white pill. A state's `tone` overrides it. */
  variant?: ActionSwapVariant;
  /** 32, 36 and 40 px tall. */
  size?: ActionSwapSize;
  /** Shows only the icon; the label becomes the button's name. */
  iconOnly?: boolean;
}
```

### Types

```ts
/** How one label turns into the next: "morph" keeps the letters two labels share and lifts the rest in; "blur" swaps
 *  the whole label through a soft blur; "roll" rolls it up through its own slot; "cascade" rolls it letter by letter. */
export type ActionSwapEffect = "morph" | "blur" | "roll" | "cascade";

export type ActionSwapTone = "neutral" | "accent" | "success" | "warning" | "danger";

export type ActionSwapVariant = "primary" | "secondary";

export type ActionSwapSize = "sm" | "md" | "lg";

export interface ActionSwapState {
  /** Unique key, used as the value, e.g. "follow". */
  id: string;
  /** Text while this state shows, e.g. "Follow". It is also the button's name. */
  label: string;
  /** A 16 px icon before the label, e.g. <UserPlus />. */
  icon?: ReactNode;
  /** Colour while this state shows: "neutral" keeps the variant's look, "accent" fills with the accent, and "success",
   *  "warning" and "danger" tint the pill and colour the icon, to confirm a result. */
  tone?: ActionSwapTone;
  /** Shown while `onAction` runs on the way into this state, e.g. "Sending" before "Sent". Without it the pill folds
   *  into a round spinner. */
  pendingLabel?: string;
  /** Milliseconds to stay in this state before moving on by itself, for a brief confirmation such as "Sent". */
  holdFor?: number;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/action-swap. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/action-swap.tsx`.
