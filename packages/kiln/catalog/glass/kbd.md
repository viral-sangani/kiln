# Kbd

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

Draws keys and shortcuts, and can show a key held down as the person presses it.

```tsx
import { Kbd, KbdCombo } from "@kilnui/react/glass";
```

Search words: keyboard shortcut, kbd, hotkey, key cap, keys.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Kbd, KbdCombo } from "@kilnui/react/glass";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Kbd ────────────────────────────────────────────────────────────────────────────────────────
const SHORTCUTS: { action: string; keys: string[]; separator?: string }[] = [
  { action: "Search everything", keys: ["⌘", "K"] },
  { action: "New invoice", keys: ["C"] },
  { action: "Go to inbox", keys: ["G", "I"], separator: "then" },
  { action: "Send the invoice", keys: ["⌘", "↵"] },
  { action: "Close the panel", keys: ["⎋"] },
];

const KEY_GLYPHS: Record<string, string> = { Meta: "⌘", Control: "⌃", Alt: "⌥", Shift: "⇧", Enter: "↵", Escape: "⎋", Backspace: "⌫", Tab: "⇥" };

const keyLabel = (key: string) => KEY_GLYPHS[key] ?? (key.length === 1 ? key.toUpperCase() : key);

export default function KbdDemo() {
  // The keys held down right now, as the labels the chips show.
  const [held, setHeld] = useState<string[]>([]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = keyLabel(e.key);
      setHeld((now) => (now.includes(k) ? now : [...now, k]));
    };
    const up = (e: KeyboardEvent) => {
      // macOS sends no keyup for other keys while ⌘ is down, so letting go of ⌘ releases everything.
      if (e.key === "Meta") return setHeld([]);
      const k = keyLabel(e.key);
      setHeld((now) => now.filter((x) => x !== k));
    };
    const release = () => setHeld([]);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, []);

  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-body font-medium leading-5 text-ink">Keyboard shortcuts</p>
        <span className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          Open with
          <Kbd variant="soft" size="md" pressed={held.includes("?")}>
            ?
          </Kbd>
        </span>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {SHORTCUTS.map((s) => (
          <li key={s.action} className="flex items-center justify-between gap-3 py-2">
            <span className="text-body leading-5 text-ink">{s.action}</span>
            <KbdCombo keys={s.keys} separator={s.separator} pressed={held} />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="flex flex-wrap items-center gap-1 text-caption leading-4 text-ink-muted">
          Hold <Kbd>⌘</Kbd> or press <Kbd>G</Kbd> to see the keys go down.
        </p>
        {/* Inverse keys sit on dark fills, like this tooltip. */}
        <span className="inline-flex items-center gap-2 rounded-control bg-contrast px-2.5 py-1.5 text-caption leading-4 text-on-contrast shadow-floating">
          Search
          <KbdCombo keys={["⌘", "K"]} variant="inverse" pressed={held} />
        </span>
      </div>
    </div>
  );
}
```

## API

### Kbd

`Kbd(props: KbdProps)`. Defaults: `variant = "outline"`, `size = "sm"`, `pressed = false`, `className = ""`.

```ts
export interface KbdProps extends NativeKbd {
  /** The Figma "Style" axis. Inverse sits on dark fills: a Primary button, a tooltip. */
  variant?: KbdVariant;
  /** 20 or 22 px tall. */
  size?: KbdSize;
  /** Draws the key held down: it sinks 1 px and darkens. Wire it to real key presses. */
  pressed?: boolean;
  /** The names of symbol keys, e.g. `{ command: "Commande", option: "Option" }`. */
  labels?: Partial<KbdLabels>;
}
```

### KbdCombo

`KbdCombo(props: KbdComboProps)`. Defaults: `variant = "outline"`, `size = "sm"`, `pressed = []`, `className = ""`.

```ts
export interface KbdComboProps extends Omit<ComponentProps<"kbd">, "children"> {
  /** The keys in order, e.g. ["⌘", "K"]. */
  keys: string[];
  variant?: KbdVariant;
  size?: KbdSize;
  /** Between keys: nothing for a chord (⌘ K), or a word for a sequence (G then I). */
  separator?: ReactNode;
  /** Labels of the keys to draw held down, e.g. ["⌘"]. */
  pressed?: string[];
  /** The names of symbol keys, passed to each key, e.g. `{ command: "Commande" }`. */
  labels?: Partial<KbdLabels>;
}
```

### Types

```ts
export type KbdVariant = "outline" | "soft" | "inverse";

export type KbdSize = "sm" | "md";

/** The names screen readers and the tooltip give symbol keys. */
export interface KbdLabels {
  /** "Command": ⌘ */
  command: string;
  /** "Shift": ⇧ */
  shift: string;
  /** "Option": ⌥ */
  option: string;
  /** "Control": ⌃ */
  control: string;
  /** "Enter": ↵ */
  enter: string;
  /** "Backspace": ⌫ */
  backspace: string;
  /** "Tab": ⇥ */
  tab: string;
  /** "Escape": ⎋ */
  escape: string;
  /** "Up arrow": ↑ */
  up: string;
  /** "Down arrow": ↓ */
  down: string;
  /** "Left arrow": ← */
  left: string;
  /** "Right arrow": → */
  right: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/kbd. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/kbd.tsx`.
