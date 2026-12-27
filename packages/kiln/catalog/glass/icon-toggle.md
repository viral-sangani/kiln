# Icon toggle

Liquid Glass theme · Actions · component · ported from beUI (MIT)

An on/off button whose glyph moves between its states, ready-made for save, pin, lock and mute, or with your own pair of icons.

```tsx
import { IconToggle } from "@kilnui/react/glass";
```

Search words: bookmark button, save button, pin button, lock toggle, mute toggle, toggle button, favourite, pressed state.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { IconToggle } from "@kilnui/react/glass";
import { Circle, CircleCheck } from "lucide-react";

const SHOPPING = [
  { id: "butter", item: "Unsalted butter, 125 g" },
  { id: "lemons", item: "Unwaxed lemons, 4" },
  { id: "eggs", item: "Free-range eggs, 6" },
];

export default function IconToggleDemo() {
  const [saved, setSaved] = useState(false);
  const [bought, setBought] = useState<Record<string, boolean>>({ eggs: true });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <article className="flex items-start justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <div className="min-w-0">
          <h3 className="text-title-sm font-semibold leading-6 text-ink">Lemon tart</h3>
          <p className="text-caption text-ink-muted">1 h 20 min · serves 8</p>
        </div>
        <IconToggle icon="bookmark" showLabel size="sm" pressed={saved} onPressedChange={setSaved} aria-label="Save Lemon tart" />
      </article>

      <div className="flex items-center justify-between gap-3 rounded-panel bg-panel px-4 py-2.5 shadow-resting">
        <span className="text-body font-medium tabular-nums leading-5 text-ink">Oven timer 14:30</span>
        <div className="flex items-center gap-1">
          <IconToggle icon="mute" variant="ghost" size="sm" aria-label="Mute timer alarm" />
          <IconToggle icon="lock" variant="ghost" size="sm" aria-label="Keep screen awake" />
          <IconToggle icon="pin" variant="ghost" size="sm" aria-label="Pin timer on top" />
        </div>
      </div>

      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {SHOPPING.map(({ id, item }) => (
          <li key={id} className="flex items-center gap-2 py-1.5 ps-1.5 pe-4">
            <IconToggle
              icon={{ off: <Circle />, on: <CircleCheck /> }}
              variant="ghost"
              size="sm"
              aria-label={`Bought ${item}`}
              pressed={bought[id] ?? false}
              onPressedChange={(next) => setBought((current) => ({ ...current, [id]: next }))}
            />
            <span className={`text-body leading-5 ${bought[id] ? "text-ink-muted line-through" : "text-ink"}`}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## API

### IconToggle

An on/off button drawn as one glyph that moves between its two states: save a recipe, pin a note, lock a setting,
mute a video, or your own pair of icons. It reports aria-pressed, keeps its name steady, and can show a word that
rolls between the two states. With reduced motion the glyph changes in place.

`IconToggle(props: IconToggleProps)`. Defaults: `defaultPressed = false`, `showLabel = false`, `variant = "outline"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface IconToggleProps extends NativeButton {
  /** The glyph: a ready-made one, e.g. "bookmark", or your own pair, e.g. `{ off: <Star />, on: <StarFilled /> }`. */
  icon: IconTogglePreset | IconToggleIcons;
  /** Whether it is on, for controlled use, e.g. `pressed={recipe.saved}`. */
  pressed?: boolean;
  /** Whether it starts on when uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the new state on every press, e.g. `(saved) => saveRecipe(recipe.id, saved)`. */
  onPressedChange?: (pressed: boolean) => void;
  /** The word while off, and the name unless `aria-label` says more, e.g. "Save". Each ready-made icon has one; give
   *  your own icons one. */
  label?: string;
  /** The word while on, e.g. "Saved". */
  pressedLabel?: string;
  /** Shows the word next to the glyph. Without it the toggle is a round icon with a tooltip. Default false. */
  showLabel?: boolean;
  /** Outline for a toggle on its own, ghost for a row of item actions or a player's controls. */
  variant?: IconToggleVariant;
  /** 32, 36 or 40 px tall, as Button's sm, md and lg. */
  size?: IconToggleSize;
  /** The name, steady while aria-pressed says whether it is on, e.g. "Save Lemon tart". */
  "aria-label"?: string;
  /** The ready-made icons' words, to translate them, e.g. `{ save: "Merken", saved: "Gemerkt" }`. `label` and `pressedLabel` still win. */
  labels?: Partial<IconToggleLabels>;
}
```

### Types

```ts
/** A ready-made glyph with its own movement: a ribbon that drops in, a pin that lands, a shackle that swings shut, or
 *  sound waves that fold away under a slash. */
export type IconTogglePreset = "bookmark" | "pin" | "lock" | "mute";

export type IconToggleSize = "sm" | "md" | "lg";

export type IconToggleVariant = "outline" | "ghost";

/** Your own pair of glyphs: one swaps for the other with a small pop. */
export interface IconToggleIcons {
  /** Shown while off, e.g. `<Star />`. */
  off: ReactNode;
  /** Shown while on, e.g. `<Star className="fill-current" />`. */
  on: ReactNode;
}

/** Every word Icon toggle writes itself: the ready-made icons' words, off and on. */
export interface IconToggleLabels {
  /** The bookmark while off: "Save". */
  save: string;
  /** The bookmark while on: "Saved". */
  saved: string;
  /** The pin while off: "Pin". */
  pin: string;
  /** The pin while on: "Pinned". */
  pinned: string;
  /** The lock while off: "Lock". */
  lock: string;
  /** The lock while on: "Locked". */
  locked: string;
  /** The speaker while off: "Mute". */
  mute: string;
  /** The speaker while on: "Muted". */
  muted: string;
  /** The name of a custom icon given no `label`: "Toggle". */
  toggle: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/icon-toggle. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/icon-toggle.tsx`.
