# Theme toggle

Porcelain theme · Choice · component · ported from UI Stacks (MIT)

A two-way Light and Dark picker with a sliding thumb, as icons or as words.

```tsx
import { ThemeToggle } from "@kiln/ui/porcelain";
```

Search words: dark mode, light mode, theme switcher, appearance, color scheme, segmented control.

## Example

```tsx
"use client";

import { ThemeToggle, type ThemeMode } from "@kiln/ui/porcelain";
import { useId, useState } from "react";

/* Theme toggle: the icon version in a header and the labelled version in a settings row, sharing one value.
   The value stays in this demo; the playground's own theme is left alone. */
const THEME_HINT: Record<ThemeMode, string> = {
  light: "Bright surfaces with dark text, best in daylight.",
  dark: "Dim surfaces that are easier on the eyes at night.",
};

export default function ThemeToggleDemo() {
  const labelId = useId();
  const hintId = useId();
  const [mode, setMode] = useState<ThemeMode>("light");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-1.5 pl-3 pr-1.5">
        <span className="truncate text-body font-medium text-ink">Workspace settings</span>
        <ThemeToggle value={mode} onValueChange={setMode} aria-label="Theme" />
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
        <ThemeToggle content="labels" value={mode} onValueChange={setMode} aria-labelledby={labelId} aria-describedby={hintId} />
      </div>
    </div>
  );
}
```

## API

### ThemeToggle

Light or Dark: two segments on a grey track, one white thumb that slides under the picked mode.
It only reports the choice; apply the theme yourself (a `.dark` class, a data attribute, a cookie).

`ThemeToggle(props: ThemeToggleProps)`. Defaults: `defaultValue = "light"`, `content = "icons"`, `lightLabel = "Light"`, `darkLabel = "Dark"`, `disabled = false`, `className = ""`.

```ts
export interface ThemeToggleProps {
  value?: ThemeMode;
  defaultValue?: ThemeMode;
  onValueChange?: (mode: ThemeMode) => void;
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
  /** Names the group (default "Theme"). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Ties the group to a note, such as a settings row's hint. */
  "aria-describedby"?: string;
}
```

### Types

```ts
export type ThemeMode = "light" | "dark";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/theme-toggle.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/choice/theme-toggle` in the playground.
