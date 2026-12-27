# Theme toggle

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

A Light and Dark picker with a sliding thumb or a single icon button, that can repaint the page with a reveal, eclipse, split or rise.

```tsx
import { ThemeToggle } from "@kilnui/react/glass";
```

Search words: dark mode, light mode, theme switcher, appearance, color scheme, segmented control, view transition, theme reveal, dark mode button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SegmentedControl, ThemeToggle, type SegmentedControlOption, type ThemeMode, type ThemeToggleTransition } from "@kilnui/react/glass";
import { useId, useState } from "react";

/* Theme toggle: the icon version in a header, the labelled version in a settings row, and the one-button version in
   a toolbar, sharing one value. Each repaints with the picked effect where the browser has view transitions. The
   value stays in this demo; the playground's own theme is left alone. */
const THEME_HINT: Record<ThemeMode, string> = {
  light: "Bright surfaces with dark text, best in daylight.",
  dark: "Dim surfaces that are easier on the eyes at night.",
};

const THEME_EFFECTS: SegmentedControlOption[] = [
  { value: "reveal", label: "Reveal" },
  { value: "eclipse", label: "Eclipse" },
  { value: "split", label: "Split" },
  { value: "rise", label: "Rise" },
];

export default function ThemeToggleDemo() {
  const labelId = useId();
  const hintId = useId();
  const [mode, setMode] = useState<ThemeMode>("light");
  const [effect, setEffect] = useState<ThemeToggleTransition>("reveal");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-1.5 pl-3 pr-1.5">
        <span className="truncate text-body font-medium text-ink">Workspace settings</span>
        <ThemeToggle value={mode} onValueChange={setMode} transition={effect} aria-label="Theme" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p id={labelId} className="text-body font-medium text-ink">
            Appearance
          </p>
          <p id={hintId} className="text-label text-ink-muted">
            {THEME_HINT[mode]}
          </p>
        </div>
        <ThemeToggle
          content="labels"
          value={mode}
          onValueChange={setMode}
          transition={effect}
          aria-labelledby={labelId}
          aria-describedby={hintId}
        />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <SegmentedControl
          aria-label="Repaint effect"
          size="sm"
          options={THEME_EFFECTS}
          value={effect}
          onValueChange={(next) => setEffect(next as ThemeToggleTransition)}
        />
        <ThemeToggle variant="button" value={mode} onValueChange={setMode} transition={effect} />
      </div>
    </div>
  );
}
```

## API

### ThemeToggle

Light or Dark: two segments on a grey track, one white thumb that slides under the picked mode.
It only reports the choice; apply the theme yourself (a `.dark` class, a data attribute, a cookie).

`ThemeToggle(props: ThemeToggleProps)`. Defaults: `defaultValue = "light"`, `variant = "segmented"`, `transition = "none"`, `content = "icons"`, `lightLabel = "Light"`, `darkLabel = "Dark"`, `disabled = false`, `className = ""`.

```ts
export interface ThemeToggleProps {
  value?: ThemeMode;
  defaultValue?: ThemeMode;
  onValueChange?: (mode: ThemeMode) => void;
  /** Segmented: Light and Dark side by side with a sliding thumb. Button: one round button whose sun turns into the
   *  moon, a toggle named "Dark mode" (`content` doesn't apply). */
  variant?: ThemeToggleVariant;
  /** How the whole page changes to the picked theme (View Transitions; at once where unsupported or with reduced
   *  motion). "reveal": a circle grows from the toggle. "eclipse": the next theme's disc crosses the page. "split": it
   *  opens from a seam down the middle. "rise": it rises from the bottom edge. "fade": a cross-fade. "none" (default).
   *  Apply the theme synchronously in onValueChange, e.g. by setting state that toggles the `.dark` class. */
  transition?: ThemeToggleTransition;
  /** Icons only (74 × 36, for headers and sidebars) or the mode names (138 × 36, for settings pages). */
  content?: "icons" | "labels";
  /** The names of the two modes: shown with `content="labels"`, and always the radios' accessible names. */
  lightLabel?: string;
  darkLabel?: string;
  /** Swap the 16 px glyphs (Lucide Sun and Moon by default). */
  lightIcon?: ReactNode;
  darkIcon?: ReactNode;
  disabled?: boolean;
  className?: string;
  /** Names the group (default "Theme"), or the button with variant="button" (default "Dark mode"). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Ties the group to a note, such as a settings row's hint. */
  "aria-describedby"?: string;
  /** The other words it writes itself, to translate them, e.g. `{ theme: "Design", darkMode: "{dark}-Modus" }`. */
  labels?: Partial<ThemeToggleLabels>;
}
```

### Types

```ts
export type ThemeMode = "light" | "dark";

/** How the page changes theme: at once, a cross-fade, or a shaped wipe (see ThemeToggleProps.transition). */
export type ThemeToggleTransition = ThemeTransitionEffect;

export type ThemeToggleVariant = "segmented" | "button";

/** The words Theme toggle writes itself, besides `lightLabel` and `darkLabel`. */
export interface ThemeToggleLabels {
  /** Names the group with no `aria-label`: "Theme". */
  theme: string;
  /** Names the button with variant="button" and no `aria-label`; `{dark}` is `darkLabel`: "{dark} mode". */
  darkMode: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/theme-toggle. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/theme-toggle.tsx`.
